import { Router } from "express";
import { db } from "@workspace/db";
import { equipmentTable } from "@workspace/db";
import { CreateEquipmentBody, UpdateEquipmentBody, ListEquipmentQueryParams, GetEquipmentParams, UpdateEquipmentParams, DeleteEquipmentParams } from "@workspace/api-zod";
import { eq, ilike, and, type SQL } from "drizzle-orm";

const router = Router();

router.get("/equipment", async (req, res) => {
  try {
    const query = ListEquipmentQueryParams.safeParse(req.query);
    const conditions: SQL[] = [];
    if (query.success) {
      if (query.data.search) {
        conditions.push(ilike(equipmentTable.name, `%${query.data.search}%`));
      }
      if (query.data.efficiency) {
        conditions.push(eq(equipmentTable.efficiencyLevel, query.data.efficiency));
      }
      if (query.data.sector) {
        conditions.push(eq(equipmentTable.sector, query.data.sector));
      }
    }
    const equipment = conditions.length > 0
      ? await db.select().from(equipmentTable).where(and(...conditions)).orderBy(equipmentTable.createdAt)
      : await db.select().from(equipmentTable).orderBy(equipmentTable.createdAt);
    res.json(equipment);
  } catch (err) {
    req.log.error({ err }, "Failed to list equipment");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/equipment", async (req, res) => {
  try {
    const body = CreateEquipmentBody.parse(req.body);
    const [equipment] = await db.insert(equipmentTable).values({
      ...body,
      updatedAt: new Date(),
    }).returning();
    res.status(201).json(equipment);
  } catch (err) {
    req.log.error({ err }, "Failed to create equipment");
    res.status(400).json({ error: "Invalid request body" });
  }
});

router.get("/equipment/:id", async (req, res) => {
  try {
    const params = GetEquipmentParams.parse({ id: parseInt(req.params.id) });
    const [equipment] = await db.select().from(equipmentTable).where(eq(equipmentTable.id, params.id));
    if (!equipment) {
      return res.status(404).json({ error: "Equipment not found" });
    }
    res.json(equipment);
  } catch (err) {
    req.log.error({ err }, "Failed to get equipment");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/equipment/:id", async (req, res) => {
  try {
    const params = UpdateEquipmentParams.parse({ id: parseInt(req.params.id) });
    const body = UpdateEquipmentBody.parse(req.body);
    const [equipment] = await db.update(equipmentTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(equipmentTable.id, params.id))
      .returning();
    if (!equipment) {
      return res.status(404).json({ error: "Equipment not found" });
    }
    res.json(equipment);
  } catch (err) {
    req.log.error({ err }, "Failed to update equipment");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.delete("/equipment/:id", async (req, res) => {
  try {
    const params = DeleteEquipmentParams.parse({ id: parseInt(req.params.id) });
    await db.delete(equipmentTable).where(eq(equipmentTable.id, params.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete equipment");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
