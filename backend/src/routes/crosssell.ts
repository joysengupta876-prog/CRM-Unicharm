import { Router } from "express";
import { db } from "../db.js";
import { activeBrandIds } from "../lib/rbac.js";
import { findCrossSellOpportunities, brandOverlapMatrix } from "../lib/identity.js";

export const crossSellRouter = Router();

crossSellRouter.get("/", async (req, res) => {
  const brandIds = activeBrandIds(req.user!, req.activeBrand);
  const [totalPersons, multiBrandPersons, multiBrandCLTV, opps, brands, matrix] = await Promise.all([
    db.person.count({ where: { customers: { some: { brandId: { in: brandIds } } } } }),
    db.person.count({ where: { brandCount: { gt: 1 }, customers: { some: { brandId: { in: brandIds } } } } }),
    db.person.aggregate({ where: { brandCount: { gt: 1 }, customers: { some: { brandId: { in: brandIds } } } }, _sum: { totalCLTV: true } }),
    findCrossSellOpportunities(brandIds, 30),
    db.brand.findMany(),
    brandOverlapMatrix(brandIds),
  ]);
  res.json({
    totalPersons,
    multiBrandPersons,
    multiBrandCLTV: multiBrandCLTV._sum.totalCLTV ?? 0,
    opps,
    brands,
    matrix,
  });
});
