import Flatten = require("../../index");

declare const points: Flatten.Point[];

const hull: Flatten.Point[] = Flatten.convexHull(points);
const hullFromPairs: Flatten.Point[] = Flatten.convexHull([[0, 0], [3, 0], [6, 0]]);

const classified: { point: Flatten.Point; kind: "vertex" | "interior" }[] =
    Flatten.classifyConvexHullPoints(points);

void hull;
void hullFromPairs;
void classified;
