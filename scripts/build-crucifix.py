#!/usr/bin/env python3
"""
Deterministic Blender 5.2 LTS generator for the Daily Office traditional
trefoil (budded) rosary crucifix.

Usage:
    /Applications/Blender.app/Contents/MacOS/Blender --background \
        --factory-startup --python webApp/scripts/build-crucifix.py -- \
        --out-glb webApp/src/assets/crucifix.glb \
        --out-blend sources/crucifix/crucifix.blend \
        --preview-dir /path/to/previews

Coordinate convention:
    All sculptural helpers work in final glTF Y-up crucifix coordinates:
        X: horizontal (+X = viewer's right / Christ's left)
        Y: vertical   (+Y = up, bottom trefoil ~ -0.542, bail center ~ +0.576)
        Z: depth      (+Z = forward toward viewer; Corpus & INRI face +Z)
    Converted into Blender Z-up space via to_blender(x, y, z) = (x, -z, y),
    which is a pure +90 deg X rotation (det = +1) that maps back identically
    when exported with glTF export_yup=True.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import struct
import sys
from pathlib import Path
from typing import Callable, Sequence

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

# ---------------------------------------------------------------------------
# Coordinate conversion helpers (glTF Y-up <-> Blender Z-up)
# ---------------------------------------------------------------------------


def to_blender(x: float, y: float, z: float) -> Vector:
    """Map glTF crucifix coords (X right, Y up, Z front) -> Blender (X, -Z, Y)."""
    return Vector((x, -z, y))


def rot_gltf_to_blender_matrix(rx: float = 0.0, ry: float = 0.0, rz: float = 0.0) -> Matrix:
    """
    Build a 4x4 rotation matrix in Blender space corresponding to an XYZ Euler
    rotation (rx, ry, rz) in glTF Y-up space.
    Since B = R_x(+90) * G, M_blender = R_x(+90) * M_gltf * R_x(-90).
    """
    r_conv = Matrix.Rotation(math.pi * 0.5, 4, "X")
    m_gltf = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    return r_conv @ m_gltf @ r_conv.inverted()


def transform_gltf_to_blender(
    pos: tuple[float, float, float],
    rot: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Matrix:
    """Return 4x4 Blender matrix placing an object at glTF `pos` with glTF XYZ `rot`."""
    t = Matrix.Translation(to_blender(*pos))
    r = rot_gltf_to_blender_matrix(*rot)
    return t @ r


# ---------------------------------------------------------------------------
# Smooth math & 2D trefoil SDF utilities
# ---------------------------------------------------------------------------


def smin(a: float, b: float, k: float) -> float:
    """Polynomial smooth minimum for organic cast-metal fillets."""
    if k <= 0.0:
        return min(a, b)
    h = max(k - abs(a - b), 0.0) / k
    return min(a, b) - h * h * k * 0.25


def sd_circle(px: float, py: float, cx: float, cy: float, r: float) -> float:
    return math.hypot(px - cx, py - cy) - r


def sd_tapered_bar_v(
    px: float,
    py: float,
    y0: float,
    y1: float,
    w0: float,
    w1: float,
    flare_power: float = 1.5,
) -> float:
    """Signed distance to a vertical bar from y0 to y1 whose half-width flares smoothly."""
    if y1 < y0:
        y0, y1 = y1, y0
        w0, w1 = w1, w0
    t = max(0.0, min(1.0, (py - y0) / max(1e-6, y1 - y0)))
    hw = w0 + (w1 - w0) * (t ** flare_power)
    dx = abs(px) - hw
    dy = max(y0 - py, py - y1)
    return math.hypot(max(dx, 0.0), max(dy, 0.0)) + min(max(dx, dy), 0.0)


def sd_tapered_bar_h(
    px: float,
    py: float,
    cy: float,
    x0: float,
    x1: float,
    h0: float,
    h1: float,
    flare_power: float = 1.5,
) -> float:
    """Signed distance to a horizontal bar symmetric across X=0."""
    return sd_tapered_bar_v(py - cy, abs(px), x0, x1, h0, h1, flare_power)


def sd_trefoil_bud(
    px: float,
    py: float,
    tip_x: float,
    tip_y: float,
    dir_x: float,
    dir_y: float,
    neck_dist: float,
    side_along: float,
    side_offset: float,
    side_radius: float,
    tip_radius: float,
) -> float:
    """
    Signed distance to a graceful three-lobed trefoil (bottony) terminal bud oriented
    along (dir_x, dir_y), whose crowning central bud tip reaches (tip_x, tip_y).
    """
    perp_x, perp_y = -dir_y, dir_x
    nx = tip_x - dir_x * neck_dist
    ny = tip_y - dir_y * neck_dist

    # Two rounded lateral clover buds flanking the neck
    s1 = sd_circle(
        px,
        py,
        nx + dir_x * side_along + perp_x * side_offset,
        ny + dir_y * side_along + perp_y * side_offset,
        side_radius,
    )
    s2 = sd_circle(
        px,
        py,
        nx + dir_x * side_along - perp_x * side_offset,
        ny + dir_y * side_along - perp_y * side_offset,
        side_radius,
    )
    # Proud crowning terminal bud centered at (tip - dir * tip_radius) so apex touches (tip_x, tip_y)
    c_x = tip_x - dir_x * tip_radius
    c_y = tip_y - dir_y * tip_radius
    s_tip = sd_circle(px, py, c_x, c_y, tip_radius)

    # Compact central heart connecting the three buds while preserving distinct clover cusps
    s_core = sd_circle(
        px,
        py,
        nx + dir_x * (side_along + 0.012),
        ny + dir_y * (side_along + 0.012),
        side_radius * 0.86,
    )

    d = min(s1, s2)
    d = smin(d, s_tip, 0.0065)
    d = smin(d, s_core, 0.0065)
    return d


# Cross canonical dimensions (glTF Y-up)
CROSS_Y = 0.165
CROSS_TOP_TIP = 0.502
CROSS_BOT_TIP = -0.542
CROSS_ARM_TIP = 0.346


def trefoil_cross_sdf(x: float, y: float) -> float:
    """
    Exact 2D signed distance field of our classic Italian trefoil (bottony)
    Latin cross in glTF (X, Y) coordinates. Negative inside, 0 on boundary.
    """
    # Four smoothly flared shafts radiating from crossing (0, CROSS_Y)
    # Tapered slightly toward a refined neck right before each three-lobed trefoil blossom
    d_up = sd_tapered_bar_v(x, y, CROSS_Y - 0.01, CROSS_TOP_TIP - 0.088, 0.056, 0.058, 1.4)
    d_dn = sd_tapered_bar_v(x, -y, -CROSS_Y - 0.01, -CROSS_BOT_TIP - 0.094, 0.057, 0.062, 1.4)
    d_lr = sd_tapered_bar_h(x, y, CROSS_Y, 0.0, CROSS_ARM_TIP - 0.088, 0.054, 0.057, 1.4)

    # Smooth cast fillet at the four inner crossing angles
    d_shafts = smin(min(d_up, d_dn), d_lr, 0.013)

    # Four aristocratic three-lobed trefoil terminals with proud central crowning buds
    bud_top = sd_trefoil_bud(
        x, y,
        tip_x=0.0, tip_y=CROSS_TOP_TIP,
        dir_x=0.0, dir_y=1.0,
        neck_dist=0.104,
        side_along=0.024, side_offset=0.045, side_radius=0.036,
        tip_radius=0.041,
    )
    bud_bot = sd_trefoil_bud(
        x, y,
        tip_x=0.0, tip_y=CROSS_BOT_TIP,
        dir_x=0.0, dir_y=-1.0,
        neck_dist=0.112,
        side_along=0.026, side_offset=0.049, side_radius=0.039,
        tip_radius=0.044,
    )
    bud_right = sd_trefoil_bud(
        x, y,
        tip_x=CROSS_ARM_TIP, tip_y=CROSS_Y,
        dir_x=1.0, dir_y=0.0,
        neck_dist=0.104,
        side_along=0.024, side_offset=0.044, side_radius=0.036,
        tip_radius=0.041,
    )
    bud_left = sd_trefoil_bud(
        x, y,
        tip_x=-CROSS_ARM_TIP, tip_y=CROSS_Y,
        dir_x=-1.0, dir_y=0.0,
        neck_dist=0.104,
        side_along=0.024, side_offset=0.044, side_radius=0.036,
        tip_radius=0.041,
    )

    d_buds = min(bud_top, bud_bot, bud_right, bud_left)
    return smin(d_shafts, d_buds, 0.0085)


def sdf_grad(fn: Callable[[float, float], float], x: float, y: float, eps: float = 1e-4) -> tuple[float, float]:
    gx = (fn(x + eps, y) - fn(x - eps, y)) / (2.0 * eps)
    gy = (fn(x, y + eps) - fn(x, y - eps)) / (2.0 * eps)
    L = math.hypot(gx, gy)
    if L < 1e-9:
        return (0.0, 0.0)
    return (gx / L, gy / L)


def trace_sdf_contour(
    fn: Callable[[float, float], float],
    level: float,
    xmin: float,
    xmax: float,
    ymin: float,
    ymax: float,
    nx: int = 260,
    ny: int = 360,
) -> list[tuple[float, float]]:
    """
    Extract the largest closed iso-contour `fn(x, y) = level` via marching squares,
    order it counter-clockwise, and polish every vertex onto the exact zero-level
    with Newton projection.
    """
    dx = (xmax - xmin) / nx
    dy = (ymax - ymin) / ny

    grid = [
        [fn(xmin + ix * dx, ymin + iy * dy) - level for ix in range(nx + 1)]
        for iy in range(ny + 1)
    ]

    def edge_pt(ix: int, iy: int, edge: int) -> tuple[tuple[int, int, int], tuple[float, float]]:
        if edge == 0:
            v0, v1 = grid[iy][ix], grid[iy][ix + 1]
            t = v0 / (v0 - v1) if abs(v0 - v1) > 1e-12 else 0.5
            return ((ix, iy, 0), (xmin + (ix + t) * dx, ymin + iy * dy))
        elif edge == 1:
            v0, v1 = grid[iy][ix + 1], grid[iy + 1][ix + 1]
            t = v0 / (v0 - v1) if abs(v0 - v1) > 1e-12 else 0.5
            return ((ix + 1, iy, 1), (xmin + (ix + 1) * dx, ymin + (iy + t) * dy))
        elif edge == 2:
            v0, v1 = grid[iy + 1][ix], grid[iy + 1][ix + 1]
            t = v0 / (v0 - v1) if abs(v0 - v1) > 1e-12 else 0.5
            return ((ix, iy + 1, 0), (xmin + (ix + t) * dx, ymin + (iy + 1) * dy))
        else:
            v0, v1 = grid[iy][ix], grid[iy + 1][ix]
            t = v0 / (v0 - v1) if abs(v0 - v1) > 1e-12 else 0.5
            return ((ix, iy, 1), (xmin + ix * dx, ymin + (iy + t) * dy))

    ms_table = {
        0: [],
        1: [(3, 0)],
        2: [(0, 1)],
        3: [(3, 1)],
        4: [(1, 2)],
        5: [(3, 2), (0, 1)],
        6: [(0, 2)],
        7: [(3, 2)],
        8: [(2, 3)],
        9: [(2, 0)],
        10: [(0, 3), (1, 2)],
        11: [(2, 1)],
        12: [(1, 3)],
        13: [(1, 0)],
        14: [(0, 3)],
        15: [],
    }

    adj: dict[tuple[int, int, int], list[tuple[int, int, int]]] = {}
    coords: dict[tuple[int, int, int], tuple[float, float]] = {}

    for iy in range(ny):
        row0 = grid[iy]
        row1 = grid[iy + 1]
        for ix in range(nx):
            idx = 0
            if row0[ix] < 0.0:
                idx |= 1
            if row0[ix + 1] < 0.0:
                idx |= 2
            if row1[ix + 1] < 0.0:
                idx |= 4
            if row1[ix] < 0.0:
                idx |= 8
            for e0, e1 in ms_table[idx]:
                k0, p0 = edge_pt(ix, iy, e0)
                k1, p1 = edge_pt(ix, iy, e1)
                coords[k0] = p0
                coords[k1] = p1
                adj.setdefault(k0, []).append(k1)
                adj.setdefault(k1, []).append(k0)

    visited: set[tuple[int, int, int]] = set()
    best_loop: list[tuple[float, float]] = []

    for start in adj:
        if start in visited:
            continue
        loop_keys = [start]
        visited.add(start)
        curr = start
        prev = None
        while True:
            nbrs = adj.get(curr, [])
            nxt = None
            for nb in nbrs:
                if nb != prev and nb not in visited:
                    nxt = nb
                    break
            if nxt is None:
                break
            visited.add(nxt)
            loop_keys.append(nxt)
            prev = curr
            curr = nxt
        if len(loop_keys) > len(best_loop):
            best_loop = [coords[k] for k in loop_keys]

    area = 0.0
    n = len(best_loop)
    for i in range(n):
        x0, y0 = best_loop[i]
        x1, y1 = best_loop[(i + 1) % n]
        area += x0 * y1 - x1 * y0
    if area < 0.0:
        best_loop.reverse()

    polished = []
    for x, y in best_loop:
        for _ in range(3):
            v = fn(x, y) - level
            gx, gy = sdf_grad(fn, x, y)
            x -= v * gx
            y -= v * gy
        polished.append((x, y))
    return polished


def resample_closed_loop(pts: list[tuple[float, float]], count: int) -> list[tuple[float, float]]:
    """Resample a closed 2D loop to `count` arc-length-uniform points."""
    n = len(pts)
    cum = [0.0]
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        cum.append(cum[-1] + math.hypot(x1 - x0, y1 - y0))
    total = cum[-1]
    out: list[tuple[float, float]] = []
    j = 0
    for k in range(count):
        target = (k / count) * total
        while j < n - 1 and cum[j + 1] < target:
            j += 1
        seg = cum[j + 1] - cum[j]
        t = (target - cum[j]) / seg if seg > 1e-12 else 0.0
        x0, y0 = pts[j]
        x1, y1 = pts[(j + 1) % n]
        out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    return out


def align_loop_start_top(pts: list[tuple[float, float]]) -> list[tuple[float, float]]:
    best_i = max(range(len(pts)), key=lambda i: pts[i][1] - abs(pts[i][0]) * 0.25)
    return pts[best_i:] + pts[:best_i]


def offset_loop_along_sdf(
    base_loop: list[tuple[float, float]],
    fn: Callable[[float, float], float],
    target_level: float,
    steps: int = 6,
) -> list[tuple[float, float]]:
    """
    Advect a closed 2D loop smoothly along the SDF gradient onto `fn(x, y) = target_level`,
    applying gentle tangential relaxation between steps to prevent vertex bunching at cusps.
    """
    pts = list(base_loop)
    n = len(pts)
    start_level = sum(fn(x, y) for x, y in pts) / n
    for s in range(1, steps + 1):
        lvl = start_level + (target_level - start_level) * (s / steps)
        nxt = []
        for x, y in pts:
            for _ in range(3):
                val = fn(x, y) - lvl
                gx, gy = sdf_grad(fn, x, y)
                x -= val * gx
                y -= val * gy
            nxt.append((x, y))
        smoothed = []
        for i in range(n):
            xm, ym = nxt[(i - 1) % n]
            xc, yc = nxt[i]
            xp, yp = nxt[(i + 1) % n]
            ax = xc * 0.64 + (xm + xp) * 0.18
            ay = yc * 0.64 + (ym + yp) * 0.18
            val = fn(ax, ay) - lvl
            gx, gy = sdf_grad(fn, ax, ay)
            ax -= val * gx
            ay -= val * gy
            smoothed.append((ax, ay))
        pts = smoothed
    return pts


# ---------------------------------------------------------------------------
# Mesh / Object utilities
# ---------------------------------------------------------------------------


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_mesh_object(name: str, bm: bmesh.types.BMesh, material: bpy.types.Material) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.validate(verbose=False)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def set_smooth(obj: bpy.types.Object, smooth: bool = True) -> None:
    mesh = obj.data
    mesh.polygons.foreach_set("use_smooth", [smooth] * len(mesh.polygons))
    mesh.update()


def clean_mesh_geometry(obj: bpy.types.Object, weld_dist: float = 0.0) -> None:
    """Remove degenerate geometry and validate mesh topology cleanly for glTF export."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    if weld_dist > 0.0:
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld_dist)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
    # Remove any loose verts/edges not part of a face
    loose_verts = [v for v in bm.verts if not v.link_faces]
    if loose_verts:
        bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")
    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.validate(verbose=False)
    obj.data.update()


def split_sharp_edges(obj: bpy.types.Object, angle_deg: float = 42.0) -> None:
    """Split sharp edges directly in BMesh so normals & point-domain AO stay razor-crisp."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.edges.ensure_lookup_table()
    thresh = math.radians(angle_deg)
    sharp = [
        e for e in bm.edges
        if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > thresh
    ]
    if sharp:
        bmesh.ops.split_edges(bm, edges=sharp)
    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.validate(verbose=False)
    set_smooth(obj, True)


def apply_all_modifiers_and_transforms(obj: bpy.types.Object) -> None:
    """Convert evaluated modifiers to final mesh and bake world transform into vertices."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    new_mesh = bpy.data.meshes.new_from_object(eval_obj, preserve_all_data_layers=True, depsgraph=depsgraph)
    new_mesh.transform(obj.matrix_world)
    new_mesh.validate(verbose=False)
    old_mesh = obj.data
    obj.modifiers.clear()
    obj.matrix_world = Matrix.Identity(4)
    obj.data = new_mesh
    if old_mesh.users == 0:
        bpy.data.meshes.remove(old_mesh)


def tri_count(obj: bpy.types.Object) -> int:
    return sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)


def join_objects(objs: list[bpy.types.Object], name: str, material: bpy.types.Material) -> bpy.types.Object:
    """Merge multiple Blender mesh objects cleanly via BMesh into one validated object."""
    bm = bmesh.new()
    for obj in objs:
        apply_all_modifiers_and_transforms(obj)
        bm.from_mesh(obj.data)
        mesh = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
    loose_verts = [v for v in bm.verts if not v.link_faces]
    if loose_verts:
        bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")
    bm.normal_update()
    res = create_mesh_object(name, bm, material)
    res.data.validate(verbose=False)
    set_smooth(res, True)
    return res


def bmesh_add_capsule(
    bm: bmesh.types.BMesh,
    p0: tuple[float, float, float],
    p1: tuple[float, float, float],
    r0: float,
    r1: float,
    scale_xy: tuple[float, float] = (1.0, 1.0),
    segments: int = 16,
    rings: int = 8,
    cap_rings: int = 4,
) -> None:
    """Add a smooth, tapered, optionally elliptical anatomical capsule between glTF points p0 and p1."""
    v0 = to_blender(*p0)
    v1 = to_blender(*p1)
    axis = v1 - v0
    length = axis.length
    if length < 1e-6:
        bmesh_add_ellipsoid(bm, p0, (r0 * scale_xy[0], r0, r0 * scale_xy[1]), segments=segments, rings=max(8, cap_rings * 2))
        return
    u = axis.normalized()
    front_hint = Vector((0.0, -1.0, 0.0))
    if abs(u.dot(front_hint)) > 0.92:
        front_hint = Vector((1.0, 0.0, 0.0))
    side = u.cross(front_hint).normalized()
    front = side.cross(u).normalized()

    stations: list[tuple[Vector, float]] = []
    for k in range(cap_rings):
        ang = -math.pi * 0.5 + (k / cap_rings) * (math.pi * 0.5)
        c = v0 + u * (r0 * math.sin(ang))
        rad = r0 * math.cos(ang)
        stations.append((c, max(1e-5, rad)))
    for k in range(rings + 1):
        t = k / rings
        c = v0.lerp(v1, t)
        rad = r0 + (r1 - r0) * t
        stations.append((c, max(1e-5, rad)))
    for k in range(1, cap_rings + 1):
        ang = (k / cap_rings) * (math.pi * 0.5)
        c = v1 + u * (r1 * math.sin(ang))
        rad = r1 * math.cos(ang)
        stations.append((c, max(1e-5, rad)))

    ring_verts: list[list[bmesh.types.BMVert]] = []
    sx, sz = scale_xy
    for c, rad in stations:
        if rad <= 2e-5:
            ring_verts.append([bm.verts.new(c)])
        else:
            rv = []
            for j in range(segments):
                theta = (j / segments) * 2.0 * math.pi
                offset = side * (math.cos(theta) * rad * sx) + front * (math.sin(theta) * rad * sz)
                rv.append(bm.verts.new(c + offset))
            ring_verts.append(rv)

    for i in range(len(ring_verts) - 1):
        r_a = ring_verts[i]
        r_b = ring_verts[i + 1]
        if len(r_a) == 1 and len(r_b) > 1:
            pole = r_a[0]
            for j in range(segments):
                bm.faces.new((pole, r_b[(j + 1) % segments], r_b[j]))
        elif len(r_a) > 1 and len(r_b) == 1:
            pole = r_b[0]
            for j in range(segments):
                bm.faces.new((r_a[j], r_a[(j + 1) % segments], pole))
        elif len(r_a) > 1 and len(r_b) > 1:
            for j in range(segments):
                jn = (j + 1) % segments
                bm.faces.new((r_a[j], r_a[jn], r_b[jn], r_b[j]))


def bmesh_add_ellipsoid(
    bm: bmesh.types.BMesh,
    center: tuple[float, float, float],
    radii: tuple[float, float, float],
    rot: tuple[float, float, float] = (0.0, 0.0, 0.0),
    segments: int = 16,
    rings: int = 12,
    extra_matrix: Matrix | None = None,
) -> None:
    """Add an ellipsoid with glTF radii (rx, ry, rz) placed at glTF `center` and `rot`."""
    mat = transform_gltf_to_blender(center, rot)
    if extra_matrix is not None:
        mat = extra_matrix @ mat
    scale_m = Matrix.Diagonal((radii[0], radii[2], radii[1], 1.0))
    bmesh.ops.create_uvsphere(
        bm,
        u_segments=segments,
        v_segments=rings,
        radius=1.0,
        matrix=mat @ scale_m,
    )


def bmesh_add_tube_along_curve(
    bm: bmesh.types.BMesh,
    points_gltf: Sequence[tuple[float, float, float]],
    radii: Sequence[float] | float,
    segments: int = 12,
    closed: bool = False,
    cap_ends: bool = True,
    elliptical_z: float = 1.0,
) -> None:
    """Sweep a smooth tube along a 3D polyline given in glTF coordinates."""
    pts = [to_blender(*p) for p in points_gltf]
    n = len(pts)
    if n < 2:
        return
    if isinstance(radii, (int, float)):
        r_list = [float(radii)] * n
    else:
        r_list = list(radii)

    tangents: list[Vector] = []
    for i in range(n):
        if closed:
            t = pts[(i + 1) % n] - pts[(i - 1) % n]
        elif i == 0:
            t = pts[1] - pts[0]
        elif i == n - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        tangents.append(t.normalized() if t.length > 1e-8 else Vector((0, 0, 1)))

    ref = Vector((0.0, -1.0, 0.0))
    if abs(tangents[0].dot(ref)) > 0.9:
        ref = Vector((1.0, 0.0, 0.0))
    nrm = (ref - tangents[0] * tangents[0].dot(ref)).normalized()
    bnrm = tangents[0].cross(nrm).normalized()

    ring_verts: list[list[bmesh.types.BMVert]] = []
    for i in range(n):
        if i > 0:
            t_prev, t_curr = tangents[i - 1], tangents[i]
            rot_q = t_prev.rotation_difference(t_curr)
            nrm = (rot_q @ nrm).normalized()
            nrm = (nrm - t_curr * t_curr.dot(nrm)).normalized()
            bnrm = t_curr.cross(nrm).normalized()

        rad = max(1e-5, r_list[i])
        rv = []
        for j in range(segments):
            th = (j / segments) * 2.0 * math.pi
            off = nrm * (math.cos(th) * rad * elliptical_z) + bnrm * (math.sin(th) * rad)
            rv.append(bm.verts.new(pts[i] + off))
        ring_verts.append(rv)

    num_links = n if closed else n - 1
    for i in range(num_links):
        ra = ring_verts[i]
        rb = ring_verts[(i + 1) % n]
        for j in range(segments):
            jn = (j + 1) % segments
            bm.faces.new((ra[j], ra[jn], rb[jn], rb[j]))

    if not closed and cap_ends:
        c0 = bm.verts.new(pts[0] - tangents[0] * r_list[0] * 0.65)
        for j in range(segments):
            bm.faces.new((c0, ring_verts[0][(j + 1) % segments], ring_verts[0][j]))
        c1 = bm.verts.new(pts[-1] + tangents[-1] * r_list[-1] * 0.65)
        for j in range(segments):
            bm.faces.new((ring_verts[-1][j], ring_verts[-1][(j + 1) % segments], c1))


# ---------------------------------------------------------------------------
# 1. Trefoil (Bottony) Cross Body + Recessed Front/Back Channels + Back Ribbing
# ---------------------------------------------------------------------------


def build_trefoil_cross(
    mat_metal: bpy.types.Material,
    mat_recess: bpy.types.Material,
) -> tuple[bpy.types.Object, bpy.types.Object]:
    """
    Build the stepped molded trefoil cross:
      - Outer stepped beveled rim, solid side wall, and delicate raised reverse
        cross-ribbed molding & central medallion (`CrucifixMetal`).
      - Front and back recessed patinated inner channels (`CrucifixRecess`).
    """
    raw_outer = trace_sdf_contour(
        trefoil_cross_sdf,
        level=0.0,
        xmin=-0.38,
        xmax=0.38,
        ymin=-0.58,
        ymax=0.54,
        nx=260,
        ny=360,
    )
    n_pts = 168
    loop_outer = align_loop_start_top(resample_closed_loop(raw_outer, n_pts))

    loop_r1 = offset_loop_along_sdf(loop_outer, trefoil_cross_sdf, -0.0042, steps=4)
    loop_r2 = offset_loop_along_sdf(loop_r1, trefoil_cross_sdf, -0.0086, steps=4)
    loop_r3 = offset_loop_along_sdf(loop_r2, trefoil_cross_sdf, -0.0128, steps=4)
    loop_r4 = offset_loop_along_sdf(loop_r3, trefoil_cross_sdf, -0.0172, steps=5)

    z_side_f = 0.016
    z_rim_outer_f = 0.0245
    z_rim_peak_f = 0.0285
    z_rim_inner_f = 0.0255
    z_recess_f = 0.0155

    z_side_b = -0.016
    z_rim_outer_b = -0.024
    z_rim_peak_b = -0.0275
    z_rim_inner_b = -0.0245
    z_recess_b = -0.0165

    # --- Metal outer frame & stepped rim ---
    bm_metal = bmesh.new()

    ring_specs = [
        (loop_r3, z_rim_inner_b),
        (loop_r2, z_rim_peak_b),
        (loop_r1, z_rim_outer_b),
        (loop_outer, z_side_b),
        (loop_outer, z_side_f),
        (loop_r1, z_rim_outer_f),
        (loop_r2, z_rim_peak_f),
        (loop_r3, z_rim_inner_f),
    ]

    rings_bm: list[list[bmesh.types.BMVert]] = []
    for loop, zv in ring_specs:
        rv = [bm_metal.verts.new(to_blender(x, y, zv)) for (x, y) in loop]
        rings_bm.append(rv)

    frame_faces: list[bmesh.types.BMFace] = []
    for ri in range(len(rings_bm) - 1):
        ra = rings_bm[ri]
        rb = rings_bm[ri + 1]
        for j in range(n_pts):
            jn = (j + 1) % n_pts
            f = bm_metal.faces.new((ra[j], ra[jn], rb[jn], rb[j]))
            frame_faces.append(f)

    # Explicitly orient open-tube frame faces outward (never rely on recalc_face_normals on open tubes!)
    bm_metal.normal_update()
    for ri in range(len(rings_bm) - 1):
        strip = frame_faces[ri * n_pts:(ri + 1) * n_pts]
        # ri=0,1,2 are back rim faces (glTF -Z => Blender +Y); ri=3 is outer side wall;
        # ri=4,5,6 are front rim faces (glTF +Z => Blender -Y).
        for j, f in enumerate(strip):
            if ri <= 2:
                if f.normal.y < 0.0:
                    f.normal_flip()
            elif ri >= 4:
                if f.normal.y > 0.0:
                    f.normal_flip()
            else:
                # Outer side wall: normal must align with outward 2D SDF gradient in (X, Z_blender = Y_gltf)
                c = f.calc_center_median()
                gx, gy = sdf_grad(trefoil_cross_sdf, c.x, c.z)
                if f.normal.x * gx + f.normal.z * gy < 0.0:
                    f.normal_flip()

    # Reverse-side decorative cross-ribbed molding & half-dome bosses (`CrucifixMetal`)
    # Built in a closed sub-BMesh so recalc_face_normals is 100% deterministic, then merged in.
    bm_back_detail = bmesh.new()

    def add_back_rib(x0: float, y0: float, x1: float, y1: float, half_w: float, z_base: float, z_top: float) -> None:
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy)
        px, py = -dy / L, dx / L
        w_top = half_w * 0.56
        b_pts = [
            (x0 - px * half_w, y0 - py * half_w, z_base),
            (x0 + px * half_w, y0 + py * half_w, z_base),
            (x1 + px * half_w, y1 + py * half_w, z_base),
            (x1 - px * half_w, y1 - py * half_w, z_base),
        ]
        t_pts = [
            (x0 - px * w_top, y0 - py * w_top, z_top),
            (x0 + px * w_top, y0 + py * w_top, z_top),
            (x1 + px * w_top, y1 + py * w_top, z_top),
            (x1 - px * w_top, y1 - py * w_top, z_top),
        ]
        bv = [bm_back_detail.verts.new(to_blender(*p)) for p in b_pts]
        tv = [bm_back_detail.verts.new(to_blender(*p)) for p in t_pts]
        bm_back_detail.faces.new((tv[0], tv[1], tv[2], tv[3]))
        bm_back_detail.faces.new((bv[3], bv[2], bv[1], bv[0]))
        for k in range(4):
            kn = (k + 1) % 4
            bm_back_detail.faces.new((bv[k], bv[kn], tv[kn], tv[k]))

    add_back_rib(0.0, CROSS_BOT_TIP + 0.095, 0.0, CROSS_TOP_TIP - 0.090, 0.013, z_recess_b + 0.001, -0.0235)
    add_back_rib(-CROSS_ARM_TIP + 0.090, CROSS_Y, CROSS_ARM_TIP - 0.090, CROSS_Y, 0.013, z_recess_b + 0.001, -0.0235)

    # Smooth half-dome bosses seated cleanly on the back recess (never poking forward toward +Z!)
    def add_back_boss_dome(cx: float, cy: float, r: float, h: float, segs: int = 16, rings: int = 5) -> None:
        z0 = z_recess_b + 0.0005
        ring_vs = []
        for ri in range(rings):
            phi = (ri / rings) * (math.pi * 0.5)  # 0 at base -> pi/2 at apex
            rr = r * math.cos(phi)
            zz = z0 - h * math.sin(phi)
            rv = [
                bm_back_detail.verts.new(to_blender(cx + math.cos((j / segs) * 2.0 * math.pi) * rr,
                                                    cy + math.sin((j / segs) * 2.0 * math.pi) * rr,
                                                    zz))
                for j in range(segs)
            ]
            ring_vs.append(rv)
        apex = bm_back_detail.verts.new(to_blender(cx, cy, z0 - h))
        base_c = bm_back_detail.verts.new(to_blender(cx, cy, z0))
        for ri in range(rings - 1):
            ra, rb = ring_vs[ri], ring_vs[ri + 1]
            for j in range(segs):
                jn = (j + 1) % segs
                bm_back_detail.faces.new((ra[j], ra[jn], rb[jn], rb[j]))
        for j in range(segs):
            jn = (j + 1) % segs
            bm_back_detail.faces.new((ring_vs[-1][j], ring_vs[-1][jn], apex))
            bm_back_detail.faces.new((base_c, ring_vs[0][jn], ring_vs[0][j]))

    back_bosses = [
        (0.0, CROSS_Y, 0.035, 0.0085),
        (0.0, CROSS_TOP_TIP - 0.056, 0.019, 0.006),
        (0.0, CROSS_BOT_TIP + 0.060, 0.021, 0.0065),
        (CROSS_ARM_TIP - 0.056, CROSS_Y, 0.019, 0.006),
        (-CROSS_ARM_TIP + 0.056, CROSS_Y, 0.019, 0.006),
    ]
    for bx, by, br, bh in back_bosses:
        add_back_boss_dome(bx, by, br, bh)

    bmesh.ops.recalc_face_normals(bm_back_detail, faces=bm_back_detail.faces)
    tmp_back = bpy.data.meshes.new("_tmp_back_detail")
    bm_back_detail.to_mesh(tmp_back)
    bm_back_detail.free()
    bm_metal.from_mesh(tmp_back)
    bpy.data.meshes.remove(tmp_back)

    bm_metal.normal_update()
    cross_metal_obj = create_mesh_object("CrossFrame", bm_metal, mat_metal)
    split_sharp_edges(cross_metal_obj, angle_deg=38.0)

    # --- Recessed front and back patinated inner channel (`CrucifixRecess`) ---
    bm_recess = bmesh.new()

    fr_top = [bm_recess.verts.new(to_blender(x, y, z_rim_inner_f)) for (x, y) in loop_r3]
    fr_bot = [bm_recess.verts.new(to_blender(x, y, z_recess_f)) for (x, y) in loop_r4]
    for j in range(n_pts):
        jn = (j + 1) % n_pts
        bm_recess.faces.new((fr_top[j], fr_top[jn], fr_bot[jn], fr_bot[j]))

    fr_edges = [bm_recess.edges.get((fr_bot[j], fr_bot[(j + 1) % n_pts])) for j in range(n_pts)]
    bmesh.ops.triangle_fill(bm_recess, use_beauty=True, use_dissolve=False, edges=fr_edges)

    bk_top = [bm_recess.verts.new(to_blender(x, y, z_rim_inner_b)) for (x, y) in loop_r3]
    bk_bot = [bm_recess.verts.new(to_blender(x, y, z_recess_b)) for (x, y) in loop_r4]
    for j in range(n_pts):
        jn = (j + 1) % n_pts
        bm_recess.faces.new((bk_bot[j], bk_bot[jn], bk_top[jn], bk_top[j]))

    bk_edges = [bm_recess.edges.get((bk_bot[j], bk_bot[(j + 1) % n_pts])) for j in range(n_pts)]
    bmesh.ops.triangle_fill(bm_recess, use_beauty=True, use_dissolve=False, edges=bk_edges)

    # Subdivide long interior floor edges so AO shadows from Corpus & scroll interpolate smoothly
    boundary_verts = set(fr_bot) | set(bk_bot)
    for thresh in (0.068, 0.058):
        long_edges = []
        for f in bm_recess.faces:
            for e in f.edges:
                if e.verts[0] in boundary_verts and e.verts[1] in boundary_verts:
                    continue
                if e.calc_length() > thresh:
                    long_edges.append(e)
        if not long_edges:
            break
        bmesh.ops.subdivide_edges(bm_recess, edges=list(set(long_edges)), cuts=1, use_grid_fill=False)
        bmesh.ops.triangulate(bm_recess, faces=bm_recess.faces)

    # CRITICAL: Never call recalc_face_normals on disconnected open dish shells!
    # Explicitly orient every front-recess face (Blender Y < 0 => glTF +Z) so normal points toward
    # Blender -Y (glTF +Z, camera-facing), and every back-recess face (Blender Y > 0 => glTF -Z)
    # so normal points toward Blender +Y (glTF -Z, rear-facing).
    bm_recess.normal_update()
    for f in bm_recess.faces:
        cy = f.calc_center_median().y
        if cy < 0.0:
            if f.normal.y > 0.0:
                f.normal_flip()
        else:
            if f.normal.y < 0.0:
                f.normal_flip()
    bm_recess.normal_update()
    cross_recess_obj = create_mesh_object("CrossRecess", bm_recess, mat_recess)
    split_sharp_edges(cross_recess_obj, angle_deg=35.0)

    return cross_metal_obj, cross_recess_obj


# ---------------------------------------------------------------------------
# 2. Fluted Collar & Cast Suspension Bail (`CrucifixMetal`)
# ---------------------------------------------------------------------------


def build_collar_and_bail(mat_metal: bpy.types.Material) -> bpy.types.Object:
    """
    Build the fluted architectural collar atop the upper trefoil bud and the
    cast oval suspension bail centered at Y = +0.576 with inner eye meeting bailY = +0.56.
    """
    bm = bmesh.new()

    profile = [
        (0.492, 0.029),
        (0.498, 0.032),
        (0.504, 0.025),
        (0.511, 0.020),
        (0.518, 0.027),
        (0.523, 0.028),
        (0.528, 0.020),
        (0.535, 0.022),
    ]
    segs = 20
    rings_bm: list[list[bmesh.types.BMVert]] = []
    for yv, rad in profile:
        rv = []
        for j in range(segs):
            th = (j / segs) * 2.0 * math.pi
            flute = 1.0 + (0.045 * math.cos(th * 10) if 0.504 <= yv <= 0.524 else 0.0)
            rv.append(bm.verts.new(to_blender(math.cos(th) * rad * flute, yv, math.sin(th) * rad * 0.85 * flute)))
        rings_bm.append(rv)

    for i in range(len(rings_bm) - 1):
        ra, rb = rings_bm[i], rings_bm[i + 1]
        for j in range(segs):
            jn = (j + 1) % segs
            bm.faces.new((ra[j], ra[jn], rb[jn], rb[j]))

    c_bot = bm.verts.new(to_blender(0.0, profile[0][0], 0.0))
    c_top = bm.verts.new(to_blender(0.0, profile[-1][0], 0.0))
    for j in range(segs):
        jn = (j + 1) % segs
        bm.faces.new((c_bot, rings_bm[0][jn], rings_bm[0][j]))
        bm.faces.new((rings_bm[-1][j], rings_bm[-1][jn], c_top))

    # Cast oval suspension bail ring in XY plane (eye facing +/-Z)
    bail_cy = 0.576
    bail_rx = 0.043
    bail_ry = 0.046
    u_steps = 28
    v_steps = 12

    bail_rings: list[list[bmesh.types.BMVert]] = []
    for i in range(u_steps):
        phi = (i / u_steps) * 2.0 * math.pi
        cx = bail_rx * math.cos(phi)
        cy = bail_cy + bail_ry * math.sin(phi)
        nx = math.cos(phi) / bail_rx
        ny = math.sin(phi) / bail_ry
        nl = math.hypot(nx, ny)
        nx, ny = nx / nl, ny / nl

        swell = 1.0 + 0.10 * (math.sin(phi) ** 2)
        tr_rad = 0.0130 * swell
        tr_z = 0.0148 * swell

        rv = []
        for j in range(v_steps):
            th = (j / v_steps) * 2.0 * math.pi
            bead = 1.0 + 0.07 * math.exp(-((math.sin(th)) ** 2) * 8.0) * max(0.0, math.cos(th))
            r_inplane = math.cos(th) * tr_rad * bead
            z_off = math.sin(th) * tr_z
            rv.append(bm.verts.new(to_blender(cx + nx * r_inplane, cy + ny * r_inplane, z_off)))
        bail_rings.append(rv)

    for i in range(u_steps):
        ra = bail_rings[i]
        rb = bail_rings[(i + 1) % u_steps]
        for j in range(v_steps):
            jn = (j + 1) % v_steps
            bm.faces.new((ra[j], ra[jn], rb[jn], rb[j]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = create_mesh_object("CollarAndBail", bm, mat_metal)
    set_smooth(obj, True)
    return obj


# ---------------------------------------------------------------------------
# 3. Radiating Crossing Starburst Rays (`CrucifixCorpus`)
# ---------------------------------------------------------------------------


def build_crossing_rays(mat_corpus: bpy.types.Material) -> bpy.types.Object:
    """
    Build delicate faceted glory/sunburst rays radiating from the four inner
    angles of the crossing behind the shoulders and head.
    """
    bm = bmesh.new()
    ray_specs = [
        (-22.0, 0.042, 0.116, 0.0056, 0.0066),
        (-11.0, 0.040, 0.144, 0.0066, 0.0076),
        (0.0,   0.038, 0.168, 0.0080, 0.0090),
        (11.0,  0.040, 0.144, 0.0066, 0.0076),
        (22.0,  0.042, 0.116, 0.0056, 0.0066),
    ]
    z_center = 0.005

    for base_deg in (45.0, 135.0, 225.0, 315.0):
        for off_deg, r0, r1, hw, ht in ray_specs:
            ang = math.radians(base_deg + off_deg)
            dx, dy = math.cos(ang), math.sin(ang)
            px, py = -dy, dx

            rm = r0 + (r1 - r0) * 0.28
            stations = [
                (r0, hw * 0.72, ht * 0.75),
                (rm, hw, ht),
                (r0 + (r1 - r0) * 0.72, hw * 0.50, ht * 0.55),
            ]
            rings = []
            for r, w, t in stations:
                cx = dx * r
                cy = CROSS_Y + dy * r
                pts = [
                    (cx + px * w, cy + py * w, z_center),
                    (cx, cy, z_center + t),
                    (cx - px * w, cy - py * w, z_center),
                    (cx, cy, z_center - t),
                ]
                rings.append([bm.verts.new(to_blender(*p)) for p in pts])

            for k in range(len(rings) - 1):
                ra, rb = rings[k], rings[k + 1]
                for j in range(4):
                    jn = (j + 1) % 4
                    bm.faces.new((ra[j], ra[jn], rb[jn], rb[j]))

            tip = bm.verts.new(to_blender(dx * r1, CROSS_Y + dy * r1, z_center))
            for j in range(4):
                jn = (j + 1) % 4
                bm.faces.new((rings[-1][j], rings[-1][jn], tip))

            root = bm.verts.new(to_blender(dx * (r0 - 0.01), CROSS_Y + dy * (r0 - 0.01), z_center))
            for j in range(4):
                jn = (j + 1) % 4
                bm.faces.new((root, rings[0][jn], rings[0][j]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = create_mesh_object("CrossingRays", bm, mat_corpus)
    split_sharp_edges(obj, angle_deg=30.0)
    return obj


# ---------------------------------------------------------------------------
# 4. Unfurled Curved INRI Titulus Scroll & 3D Serif Lettering
# ---------------------------------------------------------------------------

SCROLL_CY = 0.392
SCROLL_HALF_W = 0.056
SCROLL_HALF_H = 0.030


def scroll_surface_z(x: float, y: float) -> float:
    """Front surface Z height of the unfurled waving INRI parchment banner."""
    u = max(-1.0, min(1.0, x / SCROLL_HALF_W))
    v = max(-1.0, min(1.0, (y - SCROLL_CY) / SCROLL_HALF_H))
    arch = 0.0080 * (1.0 - u * u)
    wave = 0.0026 * math.sin(u * math.pi * 1.15)
    belly = 0.0026 * (1.0 - v * v)
    return 0.032 + arch + wave + belly


def find_serif_font() -> str | None:
    candidates = [
        "/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf",
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
        "/System/Library/Fonts/Supplemental/Bodoni 72 Smallcaps Book.ttf",
        "/System/Library/Fonts/Supplemental/Times New Roman.ttf",
    ]
    for path in candidates:
        if os.path.isfile(path):
            return path
    return None


def build_inri_scroll(
    mat_corpus: bpy.types.Material,
    mat_recess: bpy.types.Material,
) -> tuple[bpy.types.Object, bpy.types.Object]:
    """
    Build the unfurled curved parchment INRI titulus scroll with curled top/bottom
    volute lips, notched parchment ends, conformed raised 3D serif 'INRI' letters,
    and a small forged mounting pin. Fits cleanly within the upper cross arm width
    so it never pokes out behind the shaft in reverse view.
    """
    bm = bmesh.new()

    nu = 20
    nv = 8
    thick = 0.0072

    front_grid: list[list[bmesh.types.BMVert]] = []
    back_grid: list[list[bmesh.types.BMVert]] = []

    for j in range(nv + 1):
        v = -1.0 + 2.0 * (j / nv)
        row_f = []
        row_b = []
        for i in range(nu + 1):
            u = -1.0 + 2.0 * (i / nu)
            x_notch = 0.0045 * (1.0 - v * v) * (abs(u) ** 6)
            x = u * SCROLL_HALF_W - math.copysign(x_notch, u)
            y_wave = 0.0024 * math.cos(u * math.pi * 0.9) - 0.0015 * math.sin(u * math.pi * 1.15)
            h_scale = 1.0 + 0.06 * (u * u)
            y = SCROLL_CY + v * SCROLL_HALF_H * h_scale + y_wave
            zf = scroll_surface_z(x, y)
            zb = zf - thick
            row_f.append(bm.verts.new(to_blender(x, y, zf)))
            row_b.append(bm.verts.new(to_blender(x, y, zb)))
        front_grid.append(row_f)
        back_grid.append(row_b)

    for j in range(nv):
        for i in range(nu):
            bm.faces.new((front_grid[j][i], front_grid[j][i + 1], front_grid[j + 1][i + 1], front_grid[j + 1][i]))
            bm.faces.new((back_grid[j][i], back_grid[j + 1][i], back_grid[j + 1][i + 1], back_grid[j][i + 1]))

    for i in range(nu):
        bm.faces.new((front_grid[0][i], back_grid[0][i], back_grid[0][i + 1], front_grid[0][i + 1]))
        bm.faces.new((front_grid[nv][i], front_grid[nv][i + 1], back_grid[nv][i + 1], back_grid[nv][i]))
    for j in range(nv):
        bm.faces.new((front_grid[j][0], front_grid[j + 1][0], back_grid[j + 1][0], back_grid[j][0]))
        bm.faces.new((front_grid[j][nu], back_grid[j][nu], back_grid[j + 1][nu], front_grid[j + 1][nu]))

    # Curled upper & lower parchment volute lips (staying inside +/-0.058 so invisible from back)
    for side_sign in (-1.0, 1.0):
        curl_pts = []
        curl_rads = []
        for i in range(nu + 1):
            u = -1.0 + 2.0 * (i / nu)
            x = u * (SCROLL_HALF_W + 0.0015)
            y_wave = 0.0024 * math.cos(u * math.pi * 0.9) - 0.0015 * math.sin(u * math.pi * 1.15)
            h_scale = 1.0 + 0.06 * (u * u)
            y = SCROLL_CY + side_sign * (SCROLL_HALF_H * h_scale + 0.0022) + y_wave
            z = scroll_surface_z(x, y) - 0.0024 + (0.0020 if side_sign > 0 else 0.0010)
            curl_pts.append((x, y, z))
            curl_rads.append(0.0062 * (1.0 + 0.14 * (u * u)))
        bmesh_add_tube_along_curve(bm, curl_pts, curl_rads, segments=8, closed=False, cap_ends=True)

    # Solid standoff connecting scroll cleanly to recessed channel
    bmesh.ops.create_cube(
        bm,
        size=1.0,
        matrix=Matrix.Translation(to_blender(0.0, SCROLL_CY, 0.022)) @ Matrix.Diagonal((0.058, 0.018, 0.042, 1.0)),
    )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    scroll_obj = create_mesh_object("INRIScrollBody", bm, mat_corpus)
    set_smooth(scroll_obj, True)

    # Raised 3D serif "INRI" letters conformed to scroll curvature
    font_curve = bpy.data.curves.new(name="INRILettersCurve", type="FONT")
    font_curve.body = "INRI"
    font_curve.align_x = "CENTER"
    font_curve.align_y = "CENTER"
    font_curve.size = 0.040
    font_curve.space_character = 1.08
    font_curve.extrude = 0.0048
    font_curve.bevel_depth = 0.00095
    font_curve.bevel_resolution = 0
    font_curve.resolution_u = 2

    font_path = find_serif_font()
    if font_path:
        font_curve.font = bpy.data.fonts.load(font_path)

    text_obj = bpy.data.objects.new("INRILetters", font_curve)
    bpy.context.collection.objects.link(text_obj)

    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_text = text_obj.evaluated_get(depsgraph)
    text_mesh = bpy.data.meshes.new_from_object(eval_text)
    bpy.data.objects.remove(text_obj, do_unlink=True)
    bpy.data.curves.remove(font_curve)

    xs = [v.co.x for v in text_mesh.vertices]
    ys = [v.co.y for v in text_mesh.vertices]
    zs = [v.co.z for v in text_mesh.vertices]
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))
    zmin = min(zs)
    w_raw = max(xs) - min(xs)
    h_raw = max(ys) - min(ys)

    target_w = SCROLL_HALF_W * 1.62  # ~0.091
    target_h = SCROLL_HALF_H * 1.24  # ~0.037
    s_uni = min(target_w / max(1e-5, w_raw), target_h / max(1e-5, h_raw))

    for v in text_mesh.vertices:
        lx = (v.co.x - cx) * s_uni
        ly_rel = (v.co.y - cy) * s_uni
        u = max(-1.0, min(1.0, lx / SCROLL_HALF_W))
        y_wave = 0.0024 * math.cos(u * math.pi * 0.9) - 0.0015 * math.sin(u * math.pi * 1.15)
        gy = SCROLL_CY + ly_rel + y_wave
        lz = (v.co.z - zmin) - 0.0020
        gz = scroll_surface_z(lx, gy) + lz
        v.co = to_blender(lx, gy, gz)

    text_mesh.validate(verbose=False)
    text_mesh.update()
    letters_obj = bpy.data.objects.new("INRILettersMesh", text_mesh)
    bpy.context.collection.objects.link(letters_obj)
    letters_obj.data.materials.append(mat_corpus)

    clean_mesh_geometry(letters_obj, weld_dist=0.0004)
    # Triangulate cleanly to avoid n-gon validation quirks from font bevels
    bm_t = bmesh.new()
    bm_t.from_mesh(letters_obj.data)
    bmesh.ops.triangulate(bm_t, faces=bm_t.faces)
    bmesh.ops.dissolve_degenerate(bm_t, dist=1e-5, edges=bm_t.edges)
    bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
    bm_t.to_mesh(letters_obj.data)
    bm_t.free()
    letters_obj.data.validate(verbose=False)
    split_sharp_edges(letters_obj, angle_deg=35.0)

    scroll_full = join_objects([scroll_obj, letters_obj], "INRIScroll", mat_corpus)

    # Small forged mounting stud at top center of scroll (`CrucifixRecess`)
    bm_pin = bmesh.new()
    pin_y = SCROLL_CY + SCROLL_HALF_H + 0.0085
    pin_z = scroll_surface_z(0.0, pin_y) + 0.0028
    bmesh_add_ellipsoid(bm_pin, (0.0, pin_y, pin_z), (0.0058, 0.0058, 0.0048), segments=8, rings=6)
    bmesh.ops.recalc_face_normals(bm_pin, faces=bm_pin.faces)
    pin_obj = create_mesh_object("INRIPin", bm_pin, mat_recess)
    split_sharp_edges(pin_obj, angle_deg=40.0)

    return scroll_full, pin_obj


# ---------------------------------------------------------------------------
# 5. Anatomically Sculpted Classical Corpus Christi (`CrucifixCorpus`)
# ---------------------------------------------------------------------------

# Head canonical pose (shared with Crown of Thorns so it seats snugly on the brow!)
# Bowed forward (~19 deg) and tilted gracefully to His right (~16 deg, leaning crown toward -X viewer's left)
# with a gentle serene turn (~9 deg) toward His right so both sides of the face read in front & 3/4 views.
HEAD_CENTER = (-0.011, 0.258, 0.064)
HEAD_ROT = (math.radians(19.0), math.radians(-9.0), math.radians(16.0))


def head_to_gltf(local_pt: tuple[float, float, float]) -> tuple[float, float, float]:
    """Transform a point in head-local glTF coordinates into crucifix glTF coordinates."""
    m = Euler(HEAD_ROT, "XYZ").to_matrix()
    v = m @ Vector(local_pt) + Vector(HEAD_CENTER)
    return (v.x, v.y, v.z)


def add_sculpted_hand(
    bm: bmesh.types.BMesh,
    side: float,  # -1.0 = Christ's right (-X), +1.0 = Christ's left (+X)
    wrist: tuple[float, float, float],
    palm_center: tuple[float, float, float],
) -> None:
    """
    Sculpt a graceful, slender classical hand resting against the patibulum with
    defined metacarpal palm arch, tucked thumb, and four distinctly articulated curled fingers.
    """
    # Slender wrist widening cleanly into flattened palm
    bmesh_add_capsule(bm, wrist, palm_center, 0.0092, 0.0135, scale_xy=(1.05, 0.56), segments=14, rings=4)
    px, py, pz = palm_center

    # Sculpted palm body (flattened in Z against crossbar)
    bmesh_add_ellipsoid(bm, (px + side * 0.003, py, pz), (0.0145, 0.0145, 0.0072), segments=14, rings=10)
    # Thenar pad (base of thumb)
    bmesh_add_ellipsoid(bm, (px - side * 0.003, py - 0.009, pz + 0.003), (0.0095, 0.0075, 0.0062), segments=10, rings=8)

    # Thumb: emerging cleanly from lower palm and curving inward/forward
    th0 = (px - side * 0.004, py - 0.011, pz + 0.002)
    th1 = (px + side * 0.007, py - 0.016, pz + 0.009)
    th2 = (px + side * 0.016, py - 0.012, pz + 0.012)
    bmesh_add_capsule(bm, th0, th1, 0.0048, 0.0042, segments=10, rings=3)
    bmesh_add_capsule(bm, th1, th2, 0.0040, 0.0031, segments=10, rings=3)

    # Four distinctly separated, gracefully arched classical fingers
    # (clear vertical spacing prevents voxel fusion into mittens!)
    finger_specs = [
        # (y_off, len1, len2, rad, curl_z, tip_inward)
        (+0.0125, 0.0190, 0.0145, 0.0040, 0.0090, 0.003),  # Index (extended gracefully)
        (+0.0044, 0.0210, 0.0155, 0.0042, 0.0110, 0.004),  # Middle (longest)
        (-0.0038, 0.0190, 0.0135, 0.0039, 0.0145, 0.006),  # Ring (curled further)
        (-0.0114, 0.0150, 0.0108, 0.0035, 0.0165, 0.007),  # Little (most curled)
    ]
    for dy, l1, l2, rad, cz, inward in finger_specs:
        knuckle = (px + side * 0.013, py + dy, pz + 0.001)
        mid = (knuckle[0] + side * l1, knuckle[1] + dy * 0.06, knuckle[2] + cz * 0.52)
        tip = (mid[0] + side * (l2 * 0.58 - inward), mid[1] - 0.0015, mid[2] + cz * 0.48)
        bmesh_add_capsule(bm, knuckle, mid, rad, rad * 0.88, segments=10, rings=3)
        bmesh_add_capsule(bm, mid, tip, rad * 0.85, rad * 0.65, segments=10, rings=3)


def add_sculpted_foot(
    bm: bmesh.types.BMesh,
    ankle: tuple[float, float, float],
    heel: tuple[float, float, float],
    instep: tuple[float, float, float],
    ball: tuple[float, float, float],
    side: float,
) -> None:
    """Sculpt an arched classical foot with ankle malleoli, heel, high arch, and toes."""
    bmesh_add_capsule(bm, ankle, heel, 0.0125, 0.0118, scale_xy=(0.94, 1.05), segments=12, rings=3)
    bmesh_add_capsule(bm, ankle, instep, 0.0132, 0.0138, scale_xy=(1.04, 0.90), segments=12, rings=4)
    bmesh_add_capsule(bm, instep, ball, 0.0132, 0.0138, scale_xy=(1.20, 0.62), segments=12, rings=4)
    bmesh_add_capsule(bm, heel, ball, 0.0108, 0.0118, scale_xy=(1.04, 0.70), segments=12, rings=3)

    bx, by, bz = ball
    toe_specs = [
        (-side * 0.009, 0.0135, 0.0046),
        (-side * 0.002, 0.0125, 0.0036),
        (+side * 0.004, 0.0105, 0.0033),
        (+side * 0.009, 0.0085, 0.0030),
        (+side * 0.013, 0.0068, 0.0027),
    ]
    for dx, tlen, rad in toe_specs:
        t0 = (bx + dx, by - 0.003, bz + 0.001)
        t1 = (bx + dx * 1.04, by - 0.003 - tlen, bz + 0.0028)
        bmesh_add_capsule(bm, t0, t1, rad, rad * 0.72, segments=8, rings=2)


def build_corpus_christi(mat_corpus: bpy.types.Material) -> bpy.types.Object:
    """
    Build an anatomically rich sculptural armature of the Corpus Christi,
    fuse it seamlessly via fine Voxel Remesh -> Volume-Preserving Laplacian Smooth
    (applied sequentially so vertex counts match!) -> clean Decimate.
    """
    bm = bmesh.new()

    # ======================================================================
    # A. HEAD, SERENE CLASSICAL FACE, BEARD & PARTED FLOWING HAIR
    # ======================================================================
    head_mat = transform_gltf_to_blender(HEAD_CENTER, HEAD_ROT)

    # Proportionate classical cranial vault (gently lowered so crown of head sits
    # naturally above the braided crown of thorns rather than towering baldly)
    bmesh_add_ellipsoid(bm, (0.0, 0.0085, -0.002), (0.0268, 0.0300, 0.0305), segments=20, rings=14, extra_matrix=head_mat)
    # Smooth frontal forehead plane
    bmesh_add_ellipsoid(bm, (0.0, 0.0135, 0.0145), (0.0218, 0.0138, 0.0160), segments=16, rings=12, extra_matrix=head_mat)
    # Continuous oval facial mask / maxilla / jaw tapering gracefully toward chin
    bmesh_add_ellipsoid(bm, (0.0, -0.009, 0.010), (0.0220, 0.0268, 0.0225), segments=18, rings=12, extra_matrix=head_mat)

    # Clean continuous arched superciliary brow ridge framing serene recessed orbits
    brow_pts = [
        head_to_gltf((-0.0195, 0.0075, 0.0215)),
        head_to_gltf((-0.0105, 0.0110, 0.0276)),
        head_to_gltf((0.0, 0.0103, 0.0290)),
        head_to_gltf((+0.0105, 0.0110, 0.0276)),
        head_to_gltf((+0.0195, 0.0075, 0.0215)),
    ]
    bmesh_add_tube_along_curve(bm, brow_pts, [0.0048, 0.0056, 0.0054, 0.0056, 0.0048], segments=10)

    # Smooth sculpted zygomatic cheekbones below the orbital hollows
    for s in (-1.0, 1.0):
        bmesh_add_ellipsoid(bm, (s * 0.0148, -0.0048, 0.0220), (0.0110, 0.0092, 0.0105), segments=14, rings=10, extra_matrix=head_mat)

    # Noble straight classical nose seamlessly embedded from glabella to refined tip
    n_root = head_to_gltf((0.0, 0.0105, 0.0285))
    n_mid = head_to_gltf((0.0, 0.0010, 0.0325))
    n_tip = head_to_gltf((0.0, -0.0078, 0.0360))
    bmesh_add_capsule(bm, n_root, n_mid, 0.0050, 0.0046, scale_xy=(0.90, 1.15), segments=12, rings=3)
    bmesh_add_capsule(bm, n_mid, n_tip, 0.0046, 0.0044, scale_xy=(0.92, 1.10), segments=12, rings=3)
    bmesh_add_capsule(bm, head_to_gltf((0.0, 0.006, 0.024)), head_to_gltf((0.0, -0.009, 0.029)), 0.0065, 0.0062, segments=10, rings=3)

    # Sculpted moustache, lips & classical tapered beard
    bmesh_add_ellipsoid(bm, (0.0, -0.0155, 0.0265), (0.0128, 0.0058, 0.0085), segments=14, rings=10, extra_matrix=head_mat)
    bmesh_add_ellipsoid(bm, (0.0, -0.0250, 0.0215), (0.0165, 0.0135, 0.0130), segments=16, rings=12, extra_matrix=head_mat)
    for s in (-1.0, 1.0):
        b0 = head_to_gltf((s * 0.0042, -0.025, 0.023))
        b1 = head_to_gltf((s * 0.0045 - 0.0015, -0.041, 0.018))
        bmesh_add_capsule(bm, b0, b1, 0.0090, 0.0046, scale_xy=(1.05, 0.85), segments=10, rings=3)
        j0 = head_to_gltf((s * 0.0195, -0.005, 0.012))
        j1 = head_to_gltf((s * 0.0095, -0.026, 0.020))
        bmesh_add_capsule(bm, j0, j1, 0.0080, 0.0084, segments=10, rings=3)

    # Parted wavy hair locks sweeping across the scalp crown (giving subtle central part & textured
    # hair volume meeting the braided crown of thorns) and cascading down both sides of neck
    crown_hair_waves = [
        # Subtle parted scalp waves radiating left & right from a delicate central crown part
        [(-0.005, 0.033, 0.013), (-0.016, 0.029, 0.014), (-0.024, 0.021, 0.010)],
        [(-0.005, 0.036, 0.001), (-0.017, 0.032, 0.002), (-0.026, 0.022, -0.002)],
        [(-0.005, 0.034, -0.011), (-0.017, 0.028, -0.011), (-0.025, 0.016, -0.013)],
        [(+0.005, 0.033, 0.013), (+0.016, 0.029, 0.014), (+0.024, 0.021, 0.010)],
        [(+0.005, 0.036, 0.001), (+0.017, 0.032, 0.002), (+0.026, 0.022, -0.002)],
        [(+0.005, 0.034, -0.011), (+0.017, 0.028, -0.011), (+0.025, 0.016, -0.013)],
    ]
    for wave in crown_hair_waves:
        bmesh_add_tube_along_curve(bm, [head_to_gltf(p) for p in wave], [0.0058, 0.0072, 0.0068], segments=8, closed=False, cap_ends=True)

    hair_strands = [
        # Right-side locks (Christ's right / -X, cascading softly toward right shoulder)
        [(-0.007, 0.030, 0.004), (-0.025, 0.019, 0.005), (-0.029, -0.004, 0.004), (-0.026, -0.030, 0.001), (-0.022, -0.056, -0.002)],
        [(-0.009, 0.027, -0.008), (-0.028, 0.012, -0.008), (-0.030, -0.014, -0.008), (-0.027, -0.042, -0.009), (-0.024, -0.066, -0.009)],
        [(-0.008, 0.022, -0.018), (-0.024, 0.002, -0.019), (-0.024, -0.026, -0.018), (-0.020, -0.054, -0.016)],
        # Left-side locks (Christ's left / +X, hugging cleanly against neck with zero hollow gap)
        [(0.007, 0.030, 0.004), (0.024, 0.019, 0.003), (0.027, -0.004, 0.001), (0.023, -0.030, -0.003), (0.018, -0.054, -0.006)],
        [(0.009, 0.027, -0.008), (0.026, 0.012, -0.009), (0.027, -0.014, -0.010), (0.023, -0.042, -0.011), (0.019, -0.062, -0.012)],
        [(0.008, 0.022, -0.018), (0.022, 0.002, -0.019), (0.021, -0.026, -0.018), (0.017, -0.052, -0.017)],
        # Back nape hair curtain filling smoothly behind neck
        [(0.0, 0.027, -0.020), (0.0, 0.002, -0.025), (0.0, -0.028, -0.022), (0.0, -0.055, -0.018)],
    ]
    for strand in hair_strands:
        world_pts = [head_to_gltf(p) for p in strand]
        rads = [0.0082 if i < len(strand) - 1 else 0.0046 for i in range(len(strand))]
        bmesh_add_tube_along_curve(bm, world_pts, rads, segments=10, closed=False, cap_ends=True)

    # ======================================================================
    # B. NECK, TRAPEZIUS & STERNOCLEIDOMASTOID MUSCLES
    # ======================================================================
    neck_top = head_to_gltf((0.0, -0.018, -0.005))
    neck_bot = (0.0, 0.196, 0.042)
    bmesh_add_capsule(bm, neck_bot, neck_top, 0.0205, 0.0180, scale_xy=(1.08, 0.96), segments=14, rings=5)

    for s in (-1.0, 1.0):
        # Solid trapezius slope filling cleanly between neck, hair & shoulders
        bmesh_add_capsule(bm, (s * 0.010, 0.214, 0.036), (s * 0.058, 0.180, 0.039), 0.0165, 0.0165, scale_xy=(1.05, 0.85), segments=12, rings=4)
        # Sternocleidomastoid tendons forming subtle V down to sternal notch
        scm_top = head_to_gltf((s * 0.016, -0.016, -0.003))
        scm_bot = (s * 0.006, 0.192, 0.053)
        bmesh_add_capsule(bm, scm_top, scm_bot, 0.0065, 0.0058, segments=10, rings=3)

    # ======================================================================
    # C. THORAX, CLAVICLES, PECTORALS, RIBCAGE & HOLLOWED ABDOMEN
    # ======================================================================
    # Solid upper-chest / subclavicular core bridging neck, clavicles & pectorals (ZERO clavicle pinholes!)
    bmesh_add_ellipsoid(bm, (0.0, 0.184, 0.044), (0.062, 0.028, 0.024), segments=18, rings=12)
    # Upper spine / backing ribcage core anchoring cleanly against the cross (+Z=0.015)
    bmesh_add_capsule(bm, (0.0, 0.190, 0.034), (0.0, 0.095, 0.034), 0.039, 0.034, scale_xy=(1.32, 0.64), segments=18, rings=6)
    # Mid-thorax / elevated ribcage barrel
    bmesh_add_ellipsoid(bm, (0.0, 0.146, 0.044), (0.054, 0.054, 0.029), segments=20, rings=14)
    # Lower ribcage flare
    bmesh_add_ellipsoid(bm, (0.0, 0.104, 0.041), (0.045, 0.037, 0.025), segments=18, rings=12)

    # Prominent clavicles seated organically on the solid upper chest
    for s in (-1.0, 1.0):
        c0 = (s * 0.006, 0.193, 0.055)
        c1 = (s * 0.035, 0.192, 0.053)
        c2 = (s * 0.064, 0.186, 0.046)
        bmesh_add_tube_along_curve(bm, [c0, c1, c2], [0.0068, 0.0066, 0.0080], segments=10)

    # Sculpted stretched Pectoralis Major plates pulling gently upward toward the raised arms
    for s in (-1.0, 1.0):
        bmesh_add_ellipsoid(
            bm,
            (s * 0.027, 0.156, 0.059),
            (0.027, 0.0225, 0.0155),
            rot=(math.radians(-8.0), math.radians(s * 16.0), math.radians(s * 12.0)),
            segments=16,
            rings=12,
        )
        # Pectoral bridge into anterior deltoid / axilla
        bmesh_add_capsule(
            bm,
            (s * 0.032, 0.160, 0.056),
            (s * 0.080, 0.172, 0.045),
            0.0170,
            0.0135,
            scale_xy=(1.0, 0.72),
            segments=12,
            rings=4,
        )

    # Subtle sternum bridge between pectorals
    bmesh_add_capsule(bm, (0.0, 0.188, 0.055), (0.0, 0.126, 0.056), 0.0095, 0.0085, scale_xy=(1.05, 0.72), segments=10, rings=4)

    # Costal arch (pronounced inverted V lower ribcage margin framing the hollowed epigastrium)
    for s in (-1.0, 1.0):
        arch_pts = [
            (s * 0.005, 0.125, 0.059),
            (s * 0.023, 0.110, 0.057),
            (s * 0.040, 0.089, 0.049),
            (s * 0.042, 0.068, 0.040),
        ]
        bmesh_add_tube_along_curve(bm, arch_pts, [0.0085, 0.0092, 0.0094, 0.0080], segments=10)

    # Subtle lateral ribs (5 crisp anatomical rib ridges along the flanks)
    for idx in range(5):
        ry = 0.130 - idx * 0.0132
        rx_out = 0.049 - idx * 0.0022
        rx_in = 0.016 + idx * 0.0038
        rz_front = 0.057 - idx * 0.0018
        for s in (-1.0, 1.0):
            rib_pts = [
                (s * rx_in, ry + 0.003, rz_front),
                (s * (rx_out * 0.78), ry, rz_front - 0.0025),
                (s * rx_out, ry - 0.005, 0.042),
                (s * (rx_out * 0.85), ry - 0.008, 0.028),
            ]
            bmesh_add_tube_along_curve(bm, rib_pts, [0.0050, 0.0056, 0.0056, 0.0048], segments=8)

    # Hollowed epigastrium (drawn-in upper abdomen) & slender waist
    bmesh_add_capsule(bm, (0.0, 0.104, 0.036), (0.0, 0.015, 0.036), 0.034, 0.032, scale_xy=(1.12, 0.58), segments=16, rings=6)
    # Soft lower abdominal contour (rectus abdominis) descending into perizonium
    bmesh_add_ellipsoid(bm, (0.0, 0.045, 0.048), (0.025, 0.028, 0.0125), segments=14, rings=10)
    for s in (-1.0, 1.0):
        bmesh_add_capsule(bm, (s * 0.035, 0.078, 0.039), (s * 0.036, 0.020, 0.041), 0.0135, 0.016, scale_xy=(0.95, 0.82), segments=10, rings=4)
    # Pelvis core beneath perizonium
    bmesh_add_ellipsoid(bm, (0.0, -0.018, 0.038), (0.043, 0.044, 0.025), segments=16, rings=12)

    # ======================================================================
    # D. OUTSTRETCHED ARMS (GRACEFUL SLIGHT HANGING TENSION) & ARCHED HANDS
    # ======================================================================
    for s in (-1.0, 1.0):
        sh = (s * 0.066, 0.169, 0.043)      # Shoulder (hanging gently below nailed wrists!)
        bi = (s * 0.112, 0.168, 0.040)      # Mid upper arm
        el = (s * 0.155, 0.171, 0.037)      # Elbow (rising softly toward patibulum)
        fa = (s * 0.193, 0.176, 0.036)      # Forearm brachioradialis belly
        wr = (s * 0.233, 0.180, 0.033)      # Slender anatomical wrist
        pm = (s * 0.252, 0.180, 0.032)      # Palm nailed squarely in crossbar channel!

        # Rounded sculpted deltoid cap
        bmesh_add_ellipsoid(bm, (s * 0.070, 0.176, 0.043), (0.022, 0.019, 0.018), rot=(0.0, 0.0, s * 0.12), segments=14, rings=10)
        # Upper arm (humerus + stretched biceps/triceps)
        bmesh_add_capsule(bm, sh, bi, 0.0178, 0.0158, scale_xy=(1.0, 0.92), segments=14, rings=4)
        bmesh_add_capsule(bm, bi, el, 0.0158, 0.0138, scale_xy=(1.0, 0.90), segments=14, rings=4)
        bmesh_add_ellipsoid(bm, (s * 0.112, 0.173, 0.045), (0.025, 0.0095, 0.0095), segments=12, rings=8)
        # Elbow condyle
        bmesh_add_ellipsoid(bm, el, (0.0138, 0.0132, 0.0128), segments=12, rings=8)
        # Forearm: fuller brachioradialis near elbow tapering elegantly to slender wrist
        bmesh_add_capsule(bm, el, fa, 0.0144, 0.0136, scale_xy=(1.0, 0.90), segments=14, rings=4)
        bmesh_add_capsule(bm, fa, wr, 0.0136, 0.0092, scale_xy=(1.0, 0.82), segments=14, rings=4)
        # Sculpted arched hand with distinct thumb & 4 curled fingers
        add_sculpted_hand(bm, s, wr, pm)

    # ======================================================================
    # E. LEGS, KNEECAPS, CALVES & RIGHT-OVER-LEFT CROSSED FEET
    # ======================================================================
    r_hip = (-0.023, -0.042, 0.042)
    r_thigh = (-0.021, -0.098, 0.052)
    r_knee = (-0.014, -0.154, 0.061)
    r_calf = (-0.014, -0.205, 0.049)
    r_ankle = (-0.008, -0.258, 0.043)
    r_heel = (-0.009, -0.276, 0.032)
    r_instep = (-0.002, -0.288, 0.052)
    r_ball = (0.002, -0.312, 0.053)

    l_hip = (0.023, -0.042, 0.039)
    l_thigh = (0.020, -0.100, 0.048)
    l_knee = (0.014, -0.158, 0.055)
    l_calf = (0.013, -0.210, 0.042)
    l_ankle = (0.007, -0.264, 0.035)
    l_heel = (0.008, -0.284, 0.024)
    l_instep = (0.003, -0.296, 0.037)
    l_ball = (-0.001, -0.319, 0.040)

    for (hip, thigh, knee, calf, ankle, heel, instep, ball, side) in [
        (r_hip, r_thigh, r_knee, r_calf, r_ankle, r_heel, r_instep, r_ball, -1.0),
        (l_hip, l_thigh, l_knee, l_calf, l_ankle, l_heel, l_instep, l_ball, +1.0),
    ]:
        bmesh_add_capsule(bm, hip, thigh, 0.0250, 0.0220, scale_xy=(0.98, 1.02), segments=14, rings=5)
        bmesh_add_capsule(bm, thigh, knee, 0.0220, 0.0172, scale_xy=(0.96, 1.00), segments=14, rings=5)
        bmesh_add_ellipsoid(bm, (knee[0], knee[1], knee[2] + 0.0075), (0.0112, 0.0122, 0.0082), segments=12, rings=8)
        bmesh_add_capsule(bm, knee, calf, 0.0162, 0.0156, scale_xy=(0.92, 1.04), segments=14, rings=4)
        bmesh_add_ellipsoid(bm, (calf[0] + side * 0.002, calf[1] + 0.008, calf[2] - 0.008), (0.0138, 0.0235, 0.0138), segments=12, rings=8)
        bmesh_add_capsule(bm, calf, ankle, 0.0152, 0.0105, scale_xy=(0.92, 1.02), segments=14, rings=5)
        add_sculpted_foot(bm, ankle, heel, instep, ball, side)

    # Back anchor bridge seating corpus solidly against front recessed cross face
    bmesh_add_capsule(bm, (0.0, 0.165, 0.022), (0.0, -0.020, 0.022), 0.024, 0.022, scale_xy=(1.1, 0.65), segments=12, rings=4)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    corpus_obj = create_mesh_object("CorpusChristi", bm, mat_corpus)

    # ======================================================================
    # F. SEQUENTIAL FUSION: VOXEL REMESH -> LAPLACIAN SMOOTH -> CLEAN DECIMATE
    # ======================================================================
    # Step 1: Fine voxel remesh (0.0020 preserves crisp separated fingers, nose, brow & ribs!)
    remesh = corpus_obj.modifiers.new(name="VoxelRemesh", type="REMESH")
    remesh.mode = "VOXEL"
    remesh.voxel_size = 0.0020
    remesh.adaptivity = 0.0
    remesh.use_smooth_shade = True
    apply_all_modifiers_and_transforms(corpus_obj)

    # Step 2: Volume-preserving Laplacian smooth + subtle polish smooth (applied AFTER remesh
    # so vertex counts match 100% — buttery cast-silver flow while keeping crisp ribs & face!)
    lsmooth = corpus_obj.modifiers.new(name="LaplacianSmooth", type="LAPLACIANSMOOTH")
    lsmooth.lambda_factor = 0.50
    lsmooth.iterations = 5
    lsmooth.use_volume_preserve = True
    lsmooth.use_normalized = True

    psmooth = corpus_obj.modifiers.new(name="PolishSmooth", type="SMOOTH")
    psmooth.factor = 0.40
    psmooth.iterations = 3
    apply_all_modifiers_and_transforms(corpus_obj)

    # Step 3: Density-guided clean decimate preserving extra mesh density on the face, brow,
    # cheeks, and hands so specular highlights glide smoothly with zero decimation creases!
    vg = corpus_obj.vertex_groups.new(name="DecimateWeight")
    head_c = Vector(HEAD_CENTER)
    for v in corpus_obj.data.vertices:
        # Map Blender vertex back to glTF (x, z, -y)
        gx, gy, gz = v.co.x, v.co.z, -v.co.y
        d_head = (Vector((gx, gy, gz)) - head_c).length
        is_hand = abs(gx) > 0.22 and abs(gy - 0.178) < 0.045
        if d_head < 0.058 and gz > 0.045:
            # Front of face/head: strongly protected from aggressive collapse
            w = 0.12
        elif is_hand:
            w = 0.28
        elif gz < 0.028:
            # Back facing cross: collapse freely first
            w = 1.0
        else:
            w = 0.72
        vg.add([v.index], w, "REPLACE")

    raw_tris = tri_count(corpus_obj)
    target_tris = 7000
    if raw_tris > target_tris:
        dec = corpus_obj.modifiers.new(name="CleanDecimate", type="DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = max(0.02, min(1.0, target_tris / raw_tris))
        dec.vertex_group = vg.name
        dec.vertex_group_factor = 0.85
        dec.use_collapse_triangulate = True
        apply_all_modifiers_and_transforms(corpus_obj)

    # Subtle 1-pass polish smooth on face/front vertices after decimation to keep specular flow silky
    fsmooth = corpus_obj.modifiers.new(name="FinalPolish", type="SMOOTH")
    fsmooth.factor = 0.28
    fsmooth.iterations = 1
    apply_all_modifiers_and_transforms(corpus_obj)

    corpus_obj.vertex_groups.clear()
    clean_mesh_geometry(corpus_obj)
    set_smooth(corpus_obj, True)
    return corpus_obj


# ---------------------------------------------------------------------------
# 6. Draped Perizonium (Loincloth) with Diagonal Folds & Knotted Side Sash
# ---------------------------------------------------------------------------


def build_perizonium(mat_corpus: bpy.types.Material) -> bpy.types.Object:
    """
    Build a separately sculpted classical draped perizonium wrapping the hips
    with silky diagonal pleated cloth folds, asymmetric hem over the thighs, and
    a knotted hanging sash tucked cleanly along Christ's right hip (-X).
    """
    bm = bmesh.new()

    nu = 52
    nv = 24
    thick = 0.0064

    outer_grid: list[list[bmesh.types.BMVert]] = []
    inner_grid: list[list[bmesh.types.BMVert]] = []

    for j in range(nv + 1):
        v = j / nv
        row_o = []
        row_i = []
        for i in range(nu):
            theta = (i / nu) * 2.0 * math.pi
            ct = math.cos(theta)
            st = math.sin(theta)

            # Classical Baroque asymmetry: higher waistband on His left (+X), dipping softly on His right (-X);
            # lower hem descending over His left thigh (+X) and lifting over His right thigh (-X)
            y_top = 0.029 + 0.009 * ct + 0.004 * st
            y_bot = -0.073 - 0.015 * ct - 0.008 * max(0.0, st)
            y = y_top + (y_bot - y_top) * v

            rx = 0.043 + 0.0075 * math.sin(v * math.pi) + 0.0025 * v
            rz_front = 0.031 + 0.0068 * math.sin(v * math.pi) + 0.0028 * (1.0 - v)
            rz_back = 0.022

            front_w = max(0.0, min(1.0, (st + 0.35) / 1.1))
            phase = (ct * 1.15 - v * 2.55) * math.pi * 2.0
            pleat = (0.0044 * math.sin(phase) + 0.0016 * math.sin(phase * 2.0 + 0.5)) * front_w
            waist_roll = 0.0046 * math.exp(-((v - 0.06) / 0.08) ** 2) * (0.65 + 0.35 * front_w)
            hem_flare = (0.0028 * (v ** 3) + 0.0016 * math.sin(theta * 5.0) * (v ** 2)) * front_w

            dr = pleat + waist_roll + hem_flare
            cx_z = 0.039

            x_out = ct * (rx + dr)
            z_rad = (rz_front if st >= 0.0 else rz_back) + dr * (1.0 if st >= 0.0 else 0.32)
            z_out = max(0.0150, cx_z + st * z_rad)

            x_in = ct * max(0.012, rx + dr - thick)
            z_in = max(0.0150, cx_z + st * max(0.010, z_rad - thick * 0.85))

            row_o.append(bm.verts.new(to_blender(x_out, y, z_out)))
            row_i.append(bm.verts.new(to_blender(x_in, y, z_in)))
        outer_grid.append(row_o)
        inner_grid.append(row_i)

    for j in range(nv):
        for i in range(nu):
            inext = (i + 1) % nu
            bm.faces.new((outer_grid[j][i], outer_grid[j][inext], outer_grid[j + 1][inext], outer_grid[j + 1][i]))
            bm.faces.new((inner_grid[j][i], inner_grid[j + 1][i], inner_grid[j + 1][inext], inner_grid[j][inext]))

    for i in range(nu):
        inext = (i + 1) % nu
        bm.faces.new((outer_grid[0][i], inner_grid[0][i], inner_grid[0][inext], outer_grid[0][inext]))
        bm.faces.new((outer_grid[nv][i], outer_grid[nv][inext], inner_grid[nv][inext], inner_grid[nv][i]))

    # Gathered diagonal cincture waistband leading to right-hip knot
    belt_pts = []
    belt_rads = []
    for k in range(17):
        t = k / 16.0
        ang = -0.10 + t * (math.pi * 1.12)
        ct, st = math.cos(ang), math.sin(ang)
        bx = ct * 0.047
        by = 0.028 + 0.008 * ct + 0.003 * st
        bz = 0.040 + st * 0.035
        belt_pts.append((bx, by, bz))
        belt_rads.append(0.0068 + 0.0020 * math.sin(t * math.pi))
    bmesh_add_tube_along_curve(bm, belt_pts, belt_rads, segments=10, closed=False, cap_ends=True)

    # Sculpted cloth knot tucked gracefully on Christ's right hip (-X, staying inside shaft width!)
    bmesh_add_ellipsoid(bm, (-0.046, 0.007, 0.048), (0.013, 0.016, 0.0135), rot=(0.15, 0.25, -0.30), segments=14, rings=10)
    bmesh_add_ellipsoid(bm, (-0.044, 0.017, 0.053), (0.0105, 0.0105, 0.011), segments=12, rings=8)

    # Two graceful pleated hanging drapery tails cascading down the right hip/thigh
    tail1 = [
        (-0.046, 0.004, 0.049),
        (-0.050, -0.024, 0.052),
        (-0.051, -0.056, 0.049),
        (-0.048, -0.088, 0.045),
        (-0.043, -0.112, 0.040),
    ]
    bmesh_add_tube_along_curve(bm, tail1, [0.0102, 0.0118, 0.0108, 0.0082, 0.0038], segments=10, elliptical_z=0.62)

    tail2 = [
        (-0.042, 0.002, 0.053),
        (-0.045, -0.022, 0.057),
        (-0.044, -0.050, 0.056),
        (-0.039, -0.076, 0.051),
    ]
    bmesh_add_tube_along_curve(bm, tail2, [0.0088, 0.0100, 0.0085, 0.0042], segments=10, elliptical_z=0.58)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cloth_obj = create_mesh_object("Perizonium", bm, mat_corpus)

    # Step 1: Fine voxel remesh
    remesh = cloth_obj.modifiers.new(name="ClothRemesh", type="REMESH")
    remesh.mode = "VOXEL"
    remesh.voxel_size = 0.0020
    remesh.use_smooth_shade = True
    apply_all_modifiers_and_transforms(cloth_obj)

    # Step 2: Volume-preserving Laplacian smooth + polish smooth for silky carved drapery!
    lsm = cloth_obj.modifiers.new(name="ClothLaplacian", type="LAPLACIANSMOOTH")
    lsm.lambda_factor = 0.72
    lsm.iterations = 7
    lsm.use_volume_preserve = True
    lsm.use_normalized = True

    psm = cloth_obj.modifiers.new(name="ClothPolish", type="SMOOTH")
    psm.factor = 0.45
    psm.iterations = 3
    apply_all_modifiers_and_transforms(cloth_obj)

    # Step 3: Clean decimate
    raw_tris = tri_count(cloth_obj)
    target_tris = 1900
    if raw_tris > target_tris:
        dec = cloth_obj.modifiers.new(name="ClothDecimate", type="DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = max(0.02, min(1.0, target_tris / raw_tris))
        dec.use_collapse_triangulate = True
        apply_all_modifiers_and_transforms(cloth_obj)

    clean_mesh_geometry(cloth_obj)
    set_smooth(cloth_obj, True)
    return cloth_obj


# ---------------------------------------------------------------------------
# 7. Braided Crown of Thorns (`CrucifixRecess`)
# ---------------------------------------------------------------------------


def build_crown_of_thorns(mat_recess: bpy.types.Material) -> bpy.types.Object:
    """
    Build two intertwined helical twisted vine strands with sculpted organic thorns,
    seated snugly around the brow & temples of the tilted head.
    """
    bm = bmesh.new()

    n_steps = 44
    rx = 0.0298
    rz = 0.0318
    y_base = 0.0195
    z_shift = -0.0012
    twist_turns = 7.0
    helix_r = 0.0034
    vine_r = 0.0032

    for strand_idx in range(2):
        phase_off = strand_idx * math.pi
        pts = []
        for i in range(n_steps):
            phi = (i / n_steps) * 2.0 * math.pi
            y_dip = -0.0036 * math.sin(phi) + 0.0010 * math.cos(2.0 * phi)
            cx = rx * math.cos(phi)
            cy = y_base + y_dip
            cz = z_shift + rz * math.sin(phi)

            rad_dir = Vector((math.cos(phi), 0.0, math.sin(phi))).normalized()
            tw = phi * twist_turns + phase_off
            p_local = (
                cx + rad_dir.x * (math.cos(tw) * helix_r),
                cy + math.sin(tw) * helix_r,
                cz + rad_dir.z * (math.cos(tw) * helix_r),
            )
            pts.append(head_to_gltf(p_local))

        bmesh_add_tube_along_curve(bm, pts, vine_r, segments=6, closed=True, cap_ends=False)

    # 12 sharp tapered thorns around the front and temples
    n_thorns = 12
    for k in range(n_thorns):
        phi = (k / n_thorns) * 2.0 * math.pi + 0.14
        y_dip = -0.0036 * math.sin(phi) + 0.0010 * math.cos(2.0 * phi)
        base_local = Vector((rx * math.cos(phi), y_base + y_dip, z_shift + rz * math.sin(phi)))
        out_dir = Vector((math.cos(phi), 0.25 * ((-1) ** k), math.sin(phi))).normalized()
        tan_dir = Vector((-math.sin(phi), 0.0, math.cos(phi))).normalized()
        thorn_dir = (out_dir * 0.72 + tan_dir * 0.68).normalized()
        thorn_len = 0.0110 if math.sin(phi) > -0.2 else 0.0080

        p0 = head_to_gltf((base_local.x, base_local.y, base_local.z))
        p1 = head_to_gltf((
            base_local.x + thorn_dir.x * thorn_len,
            base_local.y + thorn_dir.y * thorn_len,
            base_local.z + thorn_dir.z * thorn_len,
        ))
        bmesh_add_capsule(bm, p0, p1, 0.0022, 0.0004, segments=4, rings=1, cap_rings=1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    crown_obj = create_mesh_object("CrownOfThorns", bm, mat_recess)
    set_smooth(crown_obj, True)
    return crown_obj


# ---------------------------------------------------------------------------
# 8. Three Forged Faceted Roman Nails & Architectural Suppedaneum Footrest
# ---------------------------------------------------------------------------


def add_roman_nail(bm: bmesh.types.BMesh, pos: tuple[float, float, float], scale: float = 1.0) -> None:
    """Add a forged four-sided faceted rose-head pyramidal Roman nail protruding along +Z."""
    x, y, z = pos
    s0 = 0.0040 * scale
    s1 = 0.0096 * scale
    z_back = z - 0.014 * scale
    z_collar = z + 0.002 * scale
    z_rim = z + 0.0065 * scale
    z_apex = z + 0.0145 * scale

    dirs = [(1.0, 0.0), (0.0, 1.0), (-1.0, 0.0), (0.0, -1.0)]
    r_back = [bm.verts.new(to_blender(x + dx * s0, y + dy * s0, z_back)) for dx, dy in dirs]
    r_col = [bm.verts.new(to_blender(x + dx * s0 * 1.15, y + dy * s0 * 1.15, z_collar)) for dx, dy in dirs]
    r_rim = [bm.verts.new(to_blender(x + dx * s1, y + dy * s1, z_rim)) for dx, dy in dirs]
    r_top = [bm.verts.new(to_blender(x + dx * s1 * 0.24, y + dy * s1 * 0.24, z_apex)) for dx, dy in dirs]

    rings = [r_back, r_col, r_rim, r_top]
    for ri in range(len(rings) - 1):
        ra, rb = rings[ri], rings[ri + 1]
        for j in range(4):
            jn = (j + 1) % 4
            bm.faces.new((ra[j], ra[jn], rb[jn], rb[j]))
    bm.faces.new((r_top[0], r_top[1], r_top[2], r_top[3]))
    bm.faces.new((r_back[3], r_back[2], r_back[1], r_back[0]))


def build_nails_and_footrest(
    mat_metal: bpy.types.Material,
    mat_recess: bpy.types.Material,
) -> tuple[bpy.types.Object, bpy.types.Object]:
    """
    Build three forged faceted Roman nails (`CrucifixRecess`) piercing palms &
    crossed feet, plus the architectural suppedaneum footrest corbel.
    """
    bm_recess = bmesh.new()

    # Three forged nails matching palm & crossed-instep centers
    add_roman_nail(bm_recess, (-0.252, 0.180, 0.036), scale=1.02)
    add_roman_nail(bm_recess, (+0.252, 0.180, 0.036), scale=1.02)
    add_roman_nail(bm_recess, (+0.000, -0.294, 0.056), scale=1.12)

    corbel_stations = [
        (-0.330, 0.041, 0.057),
        (-0.338, 0.037, 0.051),
        (-0.348, 0.029, 0.040),
        (-0.358, 0.021, 0.029),
        (-0.368, 0.014, 0.019),
    ]
    z_back = 0.014
    rings_c = []
    for cy, hw, zf in corbel_stations:
        pts = [
            (-hw, cy, z_back),
            (hw, cy, z_back),
            (hw * 0.90, cy, zf),
            (-hw * 0.90, cy, zf),
        ]
        rings_c.append([bm_recess.verts.new(to_blender(*p)) for p in pts])
    for ri in range(len(rings_c) - 1):
        ra, rb = rings_c[ri], rings_c[ri + 1]
        for j in range(4):
            jn = (j + 1) % 4
            bm_recess.faces.new((ra[j], ra[jn], rb[jn], rb[j]))
    bm_recess.faces.new(tuple(rings_c[0]))
    bm_recess.faces.new(tuple(reversed(rings_c[-1])))

    bmesh.ops.recalc_face_normals(bm_recess, faces=bm_recess.faces)
    nails_recess_obj = create_mesh_object("NailsAndCorbelAccent", bm_recess, mat_recess)
    split_sharp_edges(nails_recess_obj, angle_deg=32.0)

    bm_shelf = bmesh.new()
    shelf_stations = [
        (-0.318, 0.043, 0.061),
        (-0.322, 0.048, 0.066),
        (-0.329, 0.048, 0.066),
        (-0.333, 0.042, 0.059),
    ]
    rings_s = []
    for cy, hw, zf in shelf_stations:
        pts = [
            (-hw, cy, z_back),
            (hw, cy, z_back),
            (hw * 0.94, cy, zf),
            (-hw * 0.94, cy, zf),
        ]
        rings_s.append([bm_shelf.verts.new(to_blender(*p)) for p in pts])
    for ri in range(len(rings_s) - 1):
        ra, rb = rings_s[ri], rings_s[ri + 1]
        for j in range(4):
            jn = (j + 1) % 4
            bm_shelf.faces.new((ra[j], ra[jn], rb[jn], rb[j]))
    bm_shelf.faces.new(tuple(rings_s[0]))
    bm_shelf.faces.new(tuple(reversed(rings_s[-1])))

    bmesh.ops.recalc_face_normals(bm_shelf, faces=bm_shelf.faces)
    shelf_obj = create_mesh_object("FootrestLedge", bm_shelf, mat_metal)
    split_sharp_edges(shelf_obj, angle_deg=35.0)

    return shelf_obj, nails_recess_obj


# ---------------------------------------------------------------------------
# 9. Raytraced Vertex Ambient Occlusion (Deterministic BVHTree Hemisphere)
# ---------------------------------------------------------------------------


def fibonacci_hemisphere(n_samples: int) -> list[Vector]:
    """Deterministic stratified cosine-biased hemisphere directions (local +Z up)."""
    golden = (1.0 + math.sqrt(5.0)) * 0.5
    dirs: list[Vector] = []
    for i in range(n_samples):
        u = (i + 0.5) / n_samples
        z = 0.14 + 0.86 * math.sqrt(1.0 - u)
        r = math.sqrt(max(0.0, 1.0 - z * z))
        phi = 2.0 * math.pi * ((i / golden) % 1.0)
        dirs.append(Vector((r * math.cos(phi), r * math.sin(phi), z)).normalized())
    return dirs


def bake_vertex_ao(
    objects: list[bpy.types.Object],
    samples: int = 72,
    max_dist: float = 0.105,
    ao_min: float = 0.42,
    ao_max: float = 1.0,
) -> tuple[float, float]:
    """
    Bake true raytraced ambient occlusion across the combined crucifix scene
    into a linear POINT-domain FLOAT_COLOR attribute named 'Color' on every mesh.
    """
    all_verts: list[Vector] = []
    all_polys: list[tuple[int, int, int]] = []
    v_offset = 0

    for obj in objects:
        mesh = obj.data
        mesh.calc_loop_triangles()
        mw = obj.matrix_world
        for v in mesh.vertices:
            all_verts.append(mw @ v.co)
        for tri in mesh.loop_triangles:
            all_polys.append((
                tri.vertices[0] + v_offset,
                tri.vertices[1] + v_offset,
                tri.vertices[2] + v_offset,
            ))
        v_offset += len(mesh.vertices)

    bvh = BVHTree.FromPolygons(all_verts, all_polys, all_triangles=True)
    hemi = fibonacci_hemisphere(samples)
    inv_samples = 1.0 / samples

    global_min = 1.0
    global_max = 0.0

    for obj in objects:
        mesh = obj.data
        mw = obj.matrix_world
        n_verts = len(mesh.vertices)
        raw_ao = [1.0] * n_verts

        adj: list[list[int]] = [[] for _ in range(n_verts)]
        for e in mesh.edges:
            a, b = e.vertices[0], e.vertices[1]
            adj[a].append(b)
            adj[b].append(a)

        normals = [v.normal.normalized() for v in mesh.vertices]

        for idx, v in enumerate(mesh.vertices):
            p = mw @ v.co
            n = normals[idx]
            if n.length < 1e-6:
                raw_ao[idx] = 1.0
                continue

            ref = Vector((0.0, 0.0, 1.0)) if abs(n.z) < 0.9 else Vector((1.0, 0.0, 0.0))
            t = n.cross(ref).normalized()
            b = n.cross(t).normalized()

            origin = p + n * 0.0010
            occ = 0.0
            for d in hemi:
                ray_dir = t * d.x + b * d.y + n * d.z
                hit_loc, _hit_n, _hit_i, hit_dist = bvh.ray_cast(origin, ray_dir, max_dist)
                if hit_loc is not None and hit_dist is not None:
                    w = 1.0 - (hit_dist / max_dist)
                    occ += w * w * 0.48 + w * 0.52

            raw_ao[idx] = max(0.0, min(1.0, 1.0 - occ * inv_samples))

        # Normal-aware smoothing preserves crisp molding & letter edges while removing stipple
        smoothed = list(raw_ao)
        for idx in range(n_verts):
            n_self = normals[idx]
            acc = raw_ao[idx] * 2.5
            wsum = 2.5
            for nb in adj[idx]:
                if n_self.dot(normals[nb]) > 0.65:
                    acc += raw_ao[nb]
                    wsum += 1.0
            smoothed[idx] = acc / wsum

        while mesh.color_attributes:
            mesh.color_attributes.remove(mesh.color_attributes[0])
        col_attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
        mesh.color_attributes.active_color_index = 0
        mesh.color_attributes.render_color_index = 0

        for idx, val in enumerate(smoothed):
            curved = max(0.0, min(1.0, val)) ** 1.22
            ao = ao_min + (ao_max - ao_min) * curved
            col_attr.data[idx].color = (ao, ao, ao, 1.0)
            if ao < global_min:
                global_min = ao
            if ao > global_max:
                global_max = ao

        mesh.update()

    return (global_min, global_max)


# ---------------------------------------------------------------------------
# 10. Materials (Silver & Brass previews honoring baked Vertex AO)
# ---------------------------------------------------------------------------


def hex_to_linear_rgb(hex_str: str) -> tuple[float, float, float]:
    h = hex_str.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))

    def srgb_to_lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b))


def lerp_rgb(a: tuple[float, float, float], b: tuple[float, float, float], t: float) -> tuple[float, float, float]:
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def make_crucifix_material(
    name: str,
    base_rgb: tuple[float, float, float],
    metallic: float,
    roughness: float,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    if mat.node_tree is None:
        mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Color"

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    mix.inputs["A"].default_value = (*base_rgb, 1.0)

    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    nt.links.new(vcol.outputs["Color"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def set_material_palette(mats: dict[str, bpy.types.Material], palette: str) -> None:
    if palette == "brass":
        base = hex_to_linear_rgb("#c89b49")
        accent = hex_to_linear_rgb("#efd695")
        dark = hex_to_linear_rgb("#74541f")
        metalness = 0.88
        roughness = 0.26
    else:
        base = hex_to_linear_rgb("#b6bec9")
        accent = hex_to_linear_rgb("#eef2f8")
        dark = hex_to_linear_rgb("#656e7b")
        metalness = 0.92
        roughness = 0.22

    recess_col = lerp_rgb(dark, base, 0.28)
    corpus_col = lerp_rgb(accent, (1.0, 1.0, 1.0), 0.14)

    configs = {
        "CrucifixMetal": (base, metalness, roughness),
        "CrucifixRecess": (recess_col, max(0.72, metalness - 0.10), min(0.46, roughness + 0.16)),
        "CrucifixCorpus": (corpus_col, min(0.96, metalness + 0.03), max(0.16, roughness - 0.04)),
    }
    for name, (rgb, m, r) in configs.items():
        mat = mats[name]
        nt = mat.node_tree
        for node in nt.nodes:
            if node.type == "MIX":
                node.inputs["A"].default_value = (*rgb, 1.0)
            elif node.type == "BSDF_PRINCIPLED":
                node.inputs["Metallic"].default_value = m
                node.inputs["Roughness"].default_value = r


# ---------------------------------------------------------------------------
# 11. Studio Preview Renderer (Cycles CPU + OpenImageDenoise)
# ---------------------------------------------------------------------------


def setup_studio_scene(samples: int = 48) -> tuple[bpy.types.Object, bpy.types.Object]:
    bpy.ops.preferences.addon_enable(module="cycles")
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 4
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = -0.05

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    if world.node_tree is None:
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.78

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.05, 0.048, 0.044, 1.0)
    ramp.color_ramp.elements[1].position = 0.58
    ramp.color_ramp.elements[1].color = (0.28, 0.26, 0.23, 1.0)
    e_top = ramp.color_ramp.elements.new(0.92)
    e_top.color = (0.68, 0.64, 0.58, 1.0)

    map_r = nt.nodes.new("ShaderNodeMapRange")
    map_r.inputs["From Min"].default_value = -1.0
    map_r.inputs["From Max"].default_value = 1.0

    nt.links.new(tex_coord.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], map_r.inputs["Value"])
    nt.links.new(map_r.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    target = bpy.data.objects.new("CameraTarget", None)
    bpy.context.collection.objects.link(target)
    target.location = to_blender(0.0, 0.04, 0.02)

    cam_data = bpy.data.cameras.new("StudioCamera")
    cam_data.lens = 85.0
    cam_obj = bpy.data.objects.new("StudioCamera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    track = cam_obj.constraints.new(type="TRACK_TO")
    track.target = target
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"

    def add_area_light(
        name: str,
        pos_gltf: tuple[float, float, float],
        aim_gltf: tuple[float, float, float],
        energy: float,
        size: float,
        color: tuple[float, float, float],
    ) -> bpy.types.Object:
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = to_blender(*pos_gltf)
        direction = to_blender(*aim_gltf) - lo.location
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return lo

    # Gallery-grade 3-point + rim lighting that reveals subtle muscular & drapery relief
    add_area_light("KeyLight", (-1.30, 1.05, 1.45), (0.0, 0.06, 0.02), energy=95.0, size=1.45, color=(1.0, 0.96, 0.90))
    add_area_light("FillLight", (1.45, 0.20, 1.35), (0.0, 0.04, 0.02), energy=38.0, size=1.6, color=(0.86, 0.92, 1.0))
    add_area_light("RimLight", (1.05, 1.15, -0.95), (0.0, 0.12, 0.0), energy=80.0, size=0.85, color=(1.0, 0.98, 0.94))
    add_area_light("BounceLight", (-0.2, -1.25, 0.95), (0.0, -0.10, 0.02), energy=22.0, size=1.3, color=(0.98, 0.94, 0.88))
    add_area_light("BackKeyLight", (-0.95, 0.70, -1.65), (0.0, 0.05, -0.02), energy=75.0, size=1.25, color=(0.96, 0.96, 1.0))

    return cam_obj, target


def render_previews(
    preview_dir: Path,
    mats: dict[str, bpy.types.Material],
    samples: int = 48,
) -> None:
    preview_dir.mkdir(parents=True, exist_ok=True)
    cam_obj, target = setup_studio_scene(samples=samples)
    scene = bpy.context.scene

    shots = [
        # Full crucifix framed cleanly from bail crown to bottom trefoil tip with museum margins
        ("front-silver.png", "silver", 960, 1280, (0.0, 0.045, 3.05), (0.0, 0.045, 0.02), 85.0),
        # Tight sculptural close-up showing INRI scroll, bowed head, crown of thorns, torso, arms & perizonium
        ("closeup-corpus-silver.png", "silver", 1080, 1280, (0.0, 0.165, 1.66), (0.0, 0.165, 0.035), 90.0),
        # 3/4 view showing full relief depth, drape, nails, trefoil bevels & crossing rays
        ("three-quarter-silver.png", "silver", 1000, 1280, (1.22, 0.14, 2.75), (0.0, 0.045, 0.02), 85.0),
        # Reverse side showing full back molding, cross-ribbing & bosses
        ("back-silver.png", "silver", 960, 1280, (0.0, 0.045, -3.05), (0.0, 0.045, -0.02), 85.0),
        # Full crucifix in antiqued Brass
        ("front-brass.png", "brass", 960, 1280, (0.0, 0.045, 3.05), (0.0, 0.045, 0.02), 85.0),
    ]

    for fname, palette, rx, ry, cpos, tpos, lens in shots:
        set_material_palette(mats, palette)
        scene.render.resolution_x = rx
        scene.render.resolution_y = ry
        cam_obj.data.lens = lens
        cam_obj.location = to_blender(*cpos)
        target.location = to_blender(*tpos)
        scene.render.filepath = str(preview_dir / fname)
        bpy.ops.render.render(write_still=True)

    set_material_palette(mats, "silver")


# ---------------------------------------------------------------------------
# 12. GLB Verification Summary
# ---------------------------------------------------------------------------


def inspect_glb(glb_path: Path) -> dict:
    data = glb_path.read_bytes()
    magic, version, _total_len = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67 and version == 2, f"Invalid GLB header: {magic:#x} v{version}"
    jlen, jtype = struct.unpack_from("<II", data, 12)
    assert jtype == 0x4E4F534A
    gltf = json.loads(data[20:20 + jlen])
    bin_off = 20 + jlen + 8

    total_tris = 0
    total_verts = 0
    min_v = [float("inf")] * 3
    max_v = [float("-inf")] * 3
    mat_names = [m["name"] for m in gltf.get("materials", [])]
    used_mats: set[str] = set()
    ao_min, ao_max = float("inf"), float("-inf")
    per_mesh = {}
    winding_stats = {}

    def read_accessor(acc_idx: int):
        acc = gltf["accessors"][acc_idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bin_off + bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        comps = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        fmt = {5121: "B", 5123: "H", 5125: "I", 5126: "f"}[acc["componentType"]]
        vals = struct.unpack_from(f"<{acc['count'] * comps}{fmt}", data, off)
        return vals, acc

    for mesh in gltf.get("meshes", []):
        m_tris = 0
        m_verts = 0
        front_pos_z = 0
        front_neg_z = 0
        back_pos_z = 0
        back_neg_z = 0
        front_floor_bad = 0
        back_floor_bad = 0
        for prim in mesh.get("primitives", []):
            attrs = prim["attributes"]
            assert "POSITION" in attrs and "NORMAL" in attrs and "COLOR_0" in attrs, f"Missing attr in {mesh['name']}"
            if "material" in prim:
                used_mats.add(mat_names[prim["material"]])

            pos_vals, p_acc = read_accessor(attrs["POSITION"])
            _nrm_vals, _n_acc = read_accessor(attrs["NORMAL"])
            idx_vals, idx_acc = read_accessor(prim["indices"])

            total_verts += p_acc["count"]
            m_verts += p_acc["count"]
            for k in range(3):
                min_v[k] = min(min_v[k], p_acc["min"][k])
                max_v[k] = max(max_v[k], p_acc["max"][k])

            t = idx_acc["count"] // 3
            total_tris += t
            m_tris += t

            # Verify geometric CCW triangle winding for single-sided WebGL/SceneKit rendering
            for ti in range(0, len(idx_vals), 3):
                i0, i1, i2 = idx_vals[ti], idx_vals[ti + 1], idx_vals[ti + 2]
                p0 = pos_vals[3 * i0:3 * i0 + 3]
                p1 = pos_vals[3 * i1:3 * i1 + 3]
                p2 = pos_vals[3 * i2:3 * i2 + 3]
                e1 = (p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
                e2 = (p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2])
                gx = e1[1] * e2[2] - e1[2] * e2[1]
                gy = e1[2] * e2[0] - e1[0] * e2[2]
                gz = e1[0] * e2[1] - e1[1] * e2[0]
                gl = math.sqrt(gx * gx + gy * gy + gz * gz)
                if gl < 1e-12:
                    continue
                nz = gz / gl
                cz = (p0[2] + p1[2] + p2[2]) / 3.0
                if all(abs(p[2] - 0.0155) < 1e-4 for p in (p0, p1, p2)) and nz < 0.9:
                    front_floor_bad += 1
                if all(abs(p[2] + 0.0165) < 1e-4 for p in (p0, p1, p2)) and nz > -0.9:
                    back_floor_bad += 1
                if cz > 0.012:
                    if nz > 0.35:
                        front_pos_z += 1
                    elif nz < -0.35:
                        front_neg_z += 1
                elif cz < -0.012:
                    if nz > 0.35:
                        back_pos_z += 1
                    elif nz < -0.35:
                        back_neg_z += 1

            c_vals, c_acc = read_accessor(attrs["COLOR_0"])
            comps = 4 if c_acc["type"] == "VEC4" else 3
            ct = c_acc["componentType"]
            scale = 65535.0 if ct == 5123 else (255.0 if ct == 5121 else 1.0)
            for i in range(0, len(c_vals), comps):
                v = c_vals[i] / scale
                ao_min = min(ao_min, v)
                ao_max = max(ao_max, v)

        per_mesh[mesh["name"]] = {"tris": m_tris, "verts": m_verts}
        winding_stats[mesh["name"]] = {
            "front_pos_z": front_pos_z,
            "front_neg_z": front_neg_z,
            "back_pos_z": back_pos_z,
            "back_neg_z": back_neg_z,
        }
        if mesh["name"] == "CrucifixRecessMesh":
            assert front_pos_z >= 750, f"Front recess missing +Z camera-facing faces: {winding_stats[mesh['name']]}"
            assert back_neg_z >= 450, f"Back recess missing -Z rear-facing faces: {winding_stats[mesh['name']]}"
            assert front_floor_bad == 0, f"Front recess has {front_floor_bad} inverted floor triangles!"
            assert back_floor_bad == 0, f"Back recess has {back_floor_bad} inverted floor triangles!"
            assert back_pos_z == 0, f"Back recess has {back_pos_z} inward-facing +Z triangles!"

    return {
        "bytes": len(data),
        "triangles": total_tris,
        "vertices": total_verts,
        "per_mesh": per_mesh,
        "winding": winding_stats,
        "materials": sorted(used_mats),
        "bounds_min": [round(x, 4) for x in min_v],
        "bounds_max": [round(x, 4) for x in max_v],
        "ao_range": [round(ao_min, 4), round(ao_max, 4)],
    }


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(description="Build Daily Office traditional trefoil crucifix.")
    p.add_argument("--out-glb", type=Path, default=Path("webApp/src/assets/crucifix.glb"))
    p.add_argument("--out-blend", type=Path, default=Path("sources/crucifix/crucifix.blend"))
    p.add_argument("--preview-dir", type=Path, default=None)
    p.add_argument("--samples", type=int, default=48)
    p.add_argument("--skip-blend", action="store_true")
    p.add_argument("--skip-glb", action="store_true")
    return p.parse_args(argv)


def main() -> None:
    args = parse_args()
    clear_scene()

    mats = {
        "CrucifixMetal": make_crucifix_material("CrucifixMetal", hex_to_linear_rgb("#b6bec9"), 0.92, 0.22),
        "CrucifixRecess": make_crucifix_material("CrucifixRecess", hex_to_linear_rgb("#7b8491"), 0.82, 0.38),
        "CrucifixCorpus": make_crucifix_material("CrucifixCorpus", hex_to_linear_rgb("#f0f4f9"), 0.95, 0.18),
    }
    set_material_palette(mats, "silver")

    cross_frame, cross_recess = build_trefoil_cross(mats["CrucifixMetal"], mats["CrucifixRecess"])
    collar_bail = build_collar_and_bail(mats["CrucifixMetal"])
    rays = build_crossing_rays(mats["CrucifixCorpus"])
    inri_scroll, inri_pin = build_inri_scroll(mats["CrucifixCorpus"], mats["CrucifixRecess"])
    corpus = build_corpus_christi(mats["CrucifixCorpus"])
    perizonium = build_perizonium(mats["CrucifixCorpus"])
    crown = build_crown_of_thorns(mats["CrucifixRecess"])
    footrest_ledge, nails_corbel = build_nails_and_footrest(mats["CrucifixMetal"], mats["CrucifixRecess"])

    parts_summary = {
        o.name: tri_count(o)
        for o in (cross_frame, cross_recess, collar_bail, rays, inri_scroll, inri_pin, corpus, perizonium, crown, footrest_ledge, nails_corbel)
    }
    print("[crucifix] Sub-assembly triangles:", json.dumps(parts_summary))

    metal_obj = join_objects([cross_frame, collar_bail, footrest_ledge], "CrucifixMetalMesh", mats["CrucifixMetal"])
    recess_obj = join_objects([cross_recess, crown, nails_corbel, inri_pin], "CrucifixRecessMesh", mats["CrucifixRecess"])
    corpus_obj = join_objects([corpus, perizonium, inri_scroll, rays], "CrucifixCorpusMesh", mats["CrucifixCorpus"])

    export_objs = [metal_obj, recess_obj, corpus_obj]

    ao_lo, ao_hi = bake_vertex_ao(export_objs, samples=72, max_dist=0.105, ao_min=0.42, ao_max=1.0)
    print(f"[crucifix] Baked raytraced vertex AO: [{ao_lo:.4f}, {ao_hi:.4f}]")

    if not args.skip_glb:
        args.out_glb.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.object.select_all(action="DESELECT")
        for obj in export_objs:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = export_objs[0]

        bpy.ops.export_scene.gltf(
            filepath=str(args.out_glb),
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_apply=True,
            export_normals=True,
            export_texcoords=False,
            export_tangents=False,
            export_materials="EXPORT",
            export_vertex_color="ACTIVE",
            export_all_vertex_colors=False,
            export_draco_mesh_compression_enable=False,
            export_animations=False,
        )
        stats = inspect_glb(args.out_glb)
        print("[crucifix] GLB exported:", json.dumps(stats, indent=2))

    if not args.skip_blend:
        args.out_blend.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(args.out_blend))
        print(f"[crucifix] Saved .blend: {args.out_blend}")

    if args.preview_dir is not None:
        render_previews(args.preview_dir, mats, samples=args.samples)
        print(f"[crucifix] Rendered studio previews to: {args.preview_dir}")


if __name__ == "__main__":
    main()
