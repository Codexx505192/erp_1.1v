import { postInventoryDocument } from "@/modules/inventory/service";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ ok: false, error: `Метод ${req.method} не разрешён` });
  }

  try {
    const { id } = req.query;
    const result = await postInventoryDocument(id);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message || "Ошибка при проведении документа",
    });
  }
}