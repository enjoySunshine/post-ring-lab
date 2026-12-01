/**
 * Tests for the convex hull algorithm that keeps collinear boundary points
 * (the gatepost stays a vertex) and for regression of arc faces and boolean ops.
 */

import { expect } from 'chai';
import Flatten, {
    Point, Polygon, point, convexHull, classifyConvexHullPoints,
    circle, arc, BooleanOperations, ray_shoot
} from '../../index';

const { unify, intersect, subtract } = BooleanOperations;
const { INSIDE, BOUNDARY, OUTSIDE } = Flatten;

describe('#Flatten.convexHull - first batch of waypoints', function () {
    // Nine waypoints: six fence vertices (incl. gatepost) and three standing positions
    const waypoints = [
        [0, 0], [3, 0], [6, 0], [7, 4], [3, 6], [0, 4],   // fence vertices, CCW
        [2, 2], [4, 3], [5, 1]                            // interior, not vertices
    ];
    const expectedHull = [[0, 0], [3, 0], [6, 0], [7, 4], [3, 6], [0, 4]];

    it('Keeps the gatepost (3,0) as a hull vertex between (0,0) and (6,0)', function () {
        let hull = convexHull(waypoints);
        let coords = hull.map(p => [p.x, p.y]);
        expect(coords).to.deep.equal(expectedHull);
        expect(coords).to.deep.include([3, 0]);
        // gatepost sits strictly between the two bottom corners in the sequence
        expect(coords.findIndex(p => p[0] === 3 && p[1] === 0))
            .to.equal(coords.findIndex(p => p[0] === 0 && p[1] === 0) + 1);
        expect(coords.findIndex(p => p[0] === 6 && p[1] === 0))
            .to.equal(coords.findIndex(p => p[0] === 3 && p[1] === 0) + 1);
    });

    it('Excludes the interior standing positions from the vertex sequence', function () {
        let hull = convexHull(waypoints);
        let coords = hull.map(p => [p.x, p.y]);
        for (let interior of [[2, 2], [4, 3], [5, 1]]) {
            expect(coords).to.not.deep.include(interior);
        }
        expect(hull.length).to.equal(6);
    });

    it('Also treats (6,1) as an interior point, not a vertex', function () {
        let withExtra = waypoints.concat([[6, 1]]);
        let hull = convexHull(withExtra);
        let coords = hull.map(p => [p.x, p.y]);
        expect(coords).to.deep.equal(expectedHull);
        expect(coords).to.not.deep.include([6, 1]);
    });

    it('Reports the same area 33 with or without the collinear gatepost vertex', function () {
        let polygonWithPost = new Polygon(expectedHull);
        let polygonWithoutPost = new Polygon(
            expectedHull.filter(p => !(p[0] === 3 && p[1] === 0))
        );
        expect(polygonWithPost.area()).to.be.closeTo(33, 0.001);
        expect(polygonWithoutPost.area()).to.be.closeTo(33, 0.001);
    });

    it('Builds a counterclockwise face from the hull vertices', function () {
        let polygon = new Polygon(convexHull(waypoints));
        expect([...polygon.faces][0].orientation()).to.equal(Flatten.ORIENTATION.CCW);
    });

    it('Ray shooting puts the gatepost on the boundary and standing points inside', function () {
        let polygon = new Polygon(convexHull(waypoints));
        expect(ray_shoot(polygon, point(3, 0))).to.equal(BOUNDARY);
        for (let interior of [[2, 2], [4, 3], [5, 1], [6, 1]]) {
            expect(ray_shoot(polygon, point(interior[0], interior[1]))).to.equal(INSIDE);
        }
        expect(ray_shoot(polygon, point(10, 10))).to.equal(OUTSIDE);
    });

    it('Classifies waypoints as vertex or interior in input order', function () {
        let classification = classifyConvexHullPoints(waypoints);
        let kindOf = p => classification.find(c => c.point.equalTo(point(p[0], p[1]))).kind;
        expect(kindOf([3, 0])).to.equal('vertex');
        expect(kindOf([0, 0])).to.equal('vertex');
        expect(kindOf([2, 2])).to.equal('interior');
        expect(kindOf([4, 3])).to.equal('interior');
        expect(kindOf([5, 1])).to.equal('interior');
    });

    it('Accepts Flatten.Point instances as well as numeric pairs', function () {
        let asPoints = waypoints.map(p => new Point(p[0], p[1]));
        let hull = convexHull(asPoints);
        expect(hull.every(p => p instanceof Point)).to.be.true;
        expect(hull.map(p => [p.x, p.y])).to.deep.equal(expectedHull);
    });

    it('Ignores duplicate points without producing zero-length hull edges', function () {
        let duplicated = waypoints.concat([[3, 0], [3, 0], [0, 0]]);
        let hull = convexHull(duplicated);
        expect(hull.map(p => [p.x, p.y])).to.deep.equal(expectedHull);
        let polygon = new Polygon(hull);
        expect(polygon.edges.size).to.equal(6);
    });
});

describe('#Flatten.convexHull - second batch of prop points', function () {
    const waypoints = [
        [0, 3], [1, 1], [4, 0], [6, 2], [5, 5], [2, 4],  // fence vertices, CCW
        [3, 3]                                            // ornament inside
    ];
    const expectedHull = [[0, 3], [1, 1], [4, 0], [6, 2], [5, 5], [2, 4]];

    it('Returns the six fence vertices counterclockwise and leaves (3,3) inside', function () {
        let hull = convexHull(waypoints);
        expect(hull.map(p => [p.x, p.y])).to.deep.equal(expectedHull);
        expect(hull.map(p => [p.x, p.y])).to.not.deep.include([3, 3]);
    });

    it('Encloses area 18.5 and stays counterclockwise', function () {
        let polygon = new Polygon(convexHull(waypoints));
        expect(polygon.area()).to.be.closeTo(18.5, 0.001);
        expect([...polygon.faces][0].orientation()).to.equal(Flatten.ORIENTATION.CCW);
    });

    it('Puts (4,0) on the boundary and the ornament (3,3) inside', function () {
        let polygon = new Polygon(convexHull(waypoints));
        expect(ray_shoot(polygon, point(4, 0))).to.equal(BOUNDARY);
        expect(ray_shoot(polygon, point(3, 3))).to.equal(INSIDE);
        let classification = classifyConvexHullPoints(waypoints);
        let kindOf = p => classification.find(c => c.point.equalTo(point(p[0], p[1]))).kind;
        expect(kindOf([4, 0])).to.equal('vertex');
        expect(kindOf([3, 3])).to.equal('interior');
    });
});

describe('#Flatten.convexHull - degenerate inputs', function () {
    it('Returns an empty array for an empty input', function () {
        expect(convexHull([])).to.deep.equal([]);
    });
    it('Returns the single point for a one-point input', function () {
        let hull = convexHull([point(2, 2)]);
        expect(hull.length).to.equal(1);
        expect(hull[0].equalTo(point(2, 2))).to.be.true;
    });
    it('Keeps all collinear points in order along a straight line', function () {
        let hull = convexHull([[0, 0], [3, 0], [6, 0], [1, 0]]);
        expect(hull.map(p => [p.x, p.y])).to.deep.equal([[0, 0], [1, 0], [3, 0], [6, 0]]);
    });
});

describe('#Flatten regression - arc faces and boolean operations stay intact', function () {
    it('Arc face area and point inclusion keep their current results', function () {
        let polygon = new Polygon();
        // square outer face and a circular arc hole of radius 2 centered at (5,5)
        polygon.addFace([[0, 0], [10, 0], [10, 10], [0, 10]]);
        polygon.addFace(circle(point(5, 5), 2)).reverse();
        let expectedArea = 100 - Math.PI * 4;
        expect(polygon.area()).to.be.closeTo(expectedArea, 1e-9);
        expect(polygon.contains(point(5, 5))).to.be.false;       // center of the circular hole
        expect(polygon.contains(point(1, 1))).to.be.true;        // inside the island
        expect(polygon.contains(point(20, 20))).to.be.false;     // outside the square
        expect(polygon.contains(point(5, 3))).to.be.true;        // hole boundary counts as contained
    });

    it('Union, intersection and difference preserve area and keep CCW orientation', function () {
        let poly1 = new Polygon([[0, 0], [6, 0], [6, 6], [0, 6]]);
        let poly2 = new Polygon([[3, 0], [9, 0], [9, 6], [3, 6]]);

        let union = unify(poly1, poly2);
        let intersection = intersect(poly1, poly2);
        let difference = subtract(poly1, poly2);

        expect(union.area()).to.be.closeTo(54, 1e-9);
        expect(intersection.area()).to.be.closeTo(18, 1e-9);
        expect(difference.area()).to.be.closeTo(18, 1e-9);

        for (let result of [union, intersection, difference]) {
            for (let face of result.faces) {
                expect(face.orientation()).to.equal(Flatten.ORIENTATION.CCW);
            }
        }
        // operands are not mutated by the boolean operations
        expect(poly1.area()).to.be.closeTo(36, 1e-9);
        expect(poly2.area()).to.be.closeTo(36, 1e-9);
    });

    it('Hull polygons participate in boolean operations like ordinary polygons', function () {
        let hull1 = new Polygon(convexHull([
            [0, 0], [3, 0], [6, 0], [7, 4], [3, 6], [0, 4], [2, 2], [4, 3], [5, 1]
        ]));
        let hull2 = new Polygon(convexHull([
            [0, 3], [1, 1], [4, 0], [6, 2], [5, 5], [2, 4], [3, 3]
        ]));
        let union = unify(hull1, hull2);
        expect(union.area()).to.be.closeTo(hull1.area() + hull2.area() - intersect(hull1, hull2).area(), 1e-9);
        expect(hull1.area()).to.be.closeTo(33, 1e-9);
        expect(hull2.area()).to.be.closeTo(18.5, 1e-9);
        for (let face of union.faces) {
            expect(face.orientation()).to.equal(Flatten.ORIENTATION.CCW);
        }
    });
});
