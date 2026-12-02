import { createDocument, listDocuments } from "@/modules/inventory/service";

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const documents = await listDocuments();
      return res.status(200).json({ ok: true, documents });
    }

    if (req.method === "POST") {
      const created = await createDocument(req.body || {});
      return res.status(201).json({ ok: true, id: created.id, document: created });
    }

    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({ ok: false, error: `Метод ${req.method} не разрешён` });
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message || "Ошибка запроса" });
  }
}