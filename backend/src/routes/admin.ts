import { Router } from "express";
import { db } from "../db.js";
import { requirePerm } from "../middleware/auth.js";
import { activeBrandIds } from "../lib/rbac.js";

export const adminRouter = Router();

adminRouter.get("/users", requirePerm("user.read"), async (_req, res) => {
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { brandAccess: { include: { brand: true } } },
  });
  res.json({ users });
});

adminRouter.get("/brands", requirePerm("user.read"), async (_req, res) => {
  const brands = await db.brand.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { customers: true, segments: true, campaigns: true, journeys: true, templates: true } } },
  });
  res.json({ brands });
});

adminRouter.get("/audit", requirePerm("user.read"), async (_req, res) => {
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: true } });
  res.json({ logs });
});

adminRouter.get("/consent", requirePerm("user.read"), async (req, res) => {
  const brandIds = activeBrandIds(req.user!, req.activeBrand);
  const [total, email, sms, whatsapp, push] = await Promise.all([
    db.consent.count({ where: { customer: { brandId: { in: brandIds } } } }),
    db.consent.count({ where: { email: true, customer: { brandId: { in: brandIds } } } }),
    db.consent.count({ where: { sms: true, customer: { brandId: { in: brandIds } } } }),
    db.consent.count({ where: { whatsapp: true, customer: { brandId: { in: brandIds } } } }),
    db.consent.count({ where: { push: true, customer: { brandId: { in: brandIds } } } }),
  ]);
  res.json({ total, email, sms, whatsapp, push });
});
