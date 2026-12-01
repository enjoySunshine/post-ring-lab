/**
 * @module ConvexHull
 */
"use strict";
import Flatten from '../flatten';

/**
 * Signed area of the triangle (p0, p1, p2) computed as the cross product
 * of vectors (p1 - p0) and (p2 - p0).
 * Positive value means p2 is to the left of the directed line p0 -> p1 (counterclockwise turn),
 * negative means right turn (clockwise turn), zero means the points are collinear.
 * @param {Flatten.Point} p0
 * @param {Flatten.Point} p1
 * @param {Flatten.Point} p2
 * @returns {number}
 */
function cross(p0, p1, p2) {
    return (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y);
}

/**
 * Normalize accepted point inputs (Flatten.Point instances or [x, y] numeric pairs)
 * into an array of Flatten.Point, dropping duplicate points up to DP_TOL.
 * @param {Flatten.Point[]|number[][]} points
 * @returns {Flatten.Point[]}
 */
function normalizePoints(points) {
    let unique = [];
    for (let item of points) {
        let pt = item instanceof Flatten.Point ? item.clone() : new Flatten.Point(item[0], item[1]);
        if (!unique.some(other => other.equalTo(pt))) {
            unique.push(pt);
        }
    }
    return unique;
}

/**
 * Build the convex hull of a set of points using the monotone chain (Andrew) algorithm.
 *
 * Unlike the common variant that removes collinear points, this implementation keeps
 * every input point that lays on the hull boundary, including points strictly between
 * two other hull vertices. For example, a gatepost standing in the middle of a straight
 * fence edge stays a vertex of the returned loop instead of being absorbed by the edge.
 *
 * Hull vertices are returned in counterclockwise order starting at the lexicographically
 * smallest point (leftmost, then lowest). Interior points are not part of the result.
 *
 * @param {Flatten.Point[]|number[][]} points - input points, as Point instances or [x, y] pairs
 * @returns {Flatten.Point[]} hull vertices in counterclockwise order, closed loop without repeated end point
 */
export function convexHull(points) {
    let pts = normalizePoints(points);

    if (pts.length <= 1) {
        return pts;
    }

    // Lexicographic order: x ascending, then y ascending.
    pts.sort((p1, p2) => {
        if (Flatten.Utils.LT(p1.x, p2.x)) return -1;
        if (Flatten.Utils.GT(p1.x, p2.x)) return 1;
        if (Flatten.Utils.LT(p1.y, p2.y)) return -1;
        if (Flatten.Utils.GT(p1.y, p2.y)) return 1;
        return 0;
    });

    // All points collinear: the "hull" is the full ordered run of boundary points.
    let allCollinear = true;
    for (let i = 2; i < pts.length; i++) {
        if (!Flatten.Utils.EQ_0(cross(pts[0], pts[1], pts[i]))) {
            allCollinear = false;
            break;
        }
    }
    if (allCollinear) {
        return pts;
    }

    // Lower hull: pop only on a strict clockwise turn so collinear boundary points stay.
    let lower = [];
    for (let pt of pts) {
        while (lower.length >= 2 &&
               Flatten.Utils.LT(cross(lower[lower.length - 2], lower[lower.length - 1], pt), 0)) {
            lower.pop();
        }
        lower.push(pt);
    }

    // Upper hull: same rule applied over the points in reverse order.
    let upper = [];
    for (let i = pts.length - 1; i >= 0; i--) {
        let pt = pts[i];
        while (upper.length >= 2 &&
               Flatten.Utils.LT(cross(upper[upper.length - 2], upper[upper.length - 1], pt), 0)) {
            upper.pop();
        }
        upper.push(pt);
    }

    // Each chain ends with the first point of the other chain; drop those duplicates.
    lower.pop();
    upper.pop();

    return lower.concat(upper);
}

/**
 * Classify each input point against the convex hull built from the same set.
 * Points returned as hull vertices are marked "vertex"; all remaining points, which
 * lay strictly inside the hull, are marked "interior".
 *
 * @param {Flatten.Point[]|number[][]} points - input points, as Point instances or [x, y] pairs
 * @returns {{point: Flatten.Point, kind: "vertex"|"interior"}[]} classification in the order of the input points
 */
export function classifyConvexHullPoints(points) {
    let inputPoints = points.map(item =>
        item instanceof Flatten.Point ? item.clone() : new Flatten.Point(item[0], item[1]));
    let hull = convexHull(inputPoints);
    return inputPoints.map(pt => ({
        point: pt,
        kind: hull.some(vertex => vertex.equalTo(pt)) ? "vertex" : "interior"
    }));
}

Flatten.convexHull = convexHull;
Flatten.classifyConvexHullPoints = classifyConvexHullPoints;
