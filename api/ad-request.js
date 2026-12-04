const MAX_FILE_BYTES = 3 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const webhook = process.env.DISCORD_AD_REQUESTS_WEBHOOK;
  if (!webhook) {
    return res.status(503).json({ error: "Ad submissions are not configured yet." });
  }

  try {
    const { fileName, mimeType, fileBase64, note, website } = req.body || {};

    // Quietly reject automated submissions using the hidden honeypot field.
    if (website) return res.status(200).json({ success: true });

    if (typeof fileBase64 !== "string" || !fileName || !ALLOWED_TYPES.has(mimeType)) {
      return res.status(400).json({ error: "Please upload a PNG, JPG, GIF, or WebP image." });
    }

    const buffer = Buffer.from(fileBase64, "base64");
    if (!buffer.length || buffer.length > MAX_FILE_BYTES) {
      return res.status(400).json({ error: "The image must be smaller than 3 MB." });
    }

    const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "ad-image";
    const form = new FormData();
    form.append("payload_json", JSON.stringify({
      content: "New website advertisement submission",
      embeds: [{
        title: "Ad submission",
        description: typeof note === "string" ? note.slice(0, 1000) : "No additional message provided.",
        fields: [{ name: "Image", value: safeName }]
      }]
    }));
    form.append("files[0]", new Blob([buffer], { type: mimeType }), safeName);

    const discordResponse = await fetch(webhook, { method: "POST", body: form });
    if (!discordResponse.ok) {
      console.error("Discord webhook returned status:", discordResponse.status);
      return res.status(502).json({ error: "Couldn't send your request. Please try again later." });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Ad submission error:", error);
    return res.status(500).json({ error: "Something went wrong while sending your request." });
  }
}
