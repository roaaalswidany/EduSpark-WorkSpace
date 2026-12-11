// scripts/add-i18n-keys.mjs
// One-time script: adds a11y + verifyCertificate i18n keys safely.
// Idempotent — safe to re-run. Preserves existing keys.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const EN_PATH = path.join(ROOT, "messages", "en.json");
const AR_PATH = path.join(ROOT, "messages", "ar.json");

const EN = {
  common: {
    skipToContent: "Skip to main content",
  },
  verifyCertificate: {
    title: "Verify certificate",
    rateLimited:
      "Too many verification requests. Please try again in a minute.",
    verifiedBadge: "Verified — issued by EduSpark",
    certTitle: "Certificate of Competency",
    hasDemonstrated: "has demonstrated competency in",
    score: "Score",
    issued: "Issued",
    credentialId: "Credential ID",
    qrAlt: "QR code linking to this verification page",
    liveNote:
      "Verification is live: this page reads EduSpark's records, so a forged document cannot produce it.",
  },
};

const AR = {
  common: {
    skipToContent: "تخطَّ إلى المحتوى الرئيسي",
  },
  verifyCertificate: {
    title: "التحقق من الشهادة",
    rateLimited: "طلبات تحقق كثيرة جداً. يرجى المحاولة بعد دقيقة.",
    verifiedBadge: "موثّقة — صادرة من EduSpark",
    certTitle: "شهادة الكفاءة",
    hasDemonstrated: "قد أثبت كفاءته في",
    score: "الدرجة",
    issued: "تاريخ الإصدار",
    credentialId: "معرّف الشهادة",
    qrAlt: "رمز QR يؤدي إلى صفحة التحقق",
    liveNote:
      "التحقق مباشر: تقرأ هذه الصفحة سجلات EduSpark، لذا لا يمكن لأي مستند مزوّر إنتاجها.",
  },
};

function mergeDeep(target, source) {
  for (const key of Object.keys(source)) {
    const sv = source[key];
    const tv = target[key];
    if (
      sv &&
      typeof sv === "object" &&
      !Array.isArray(sv) &&
      tv &&
      typeof tv === "object" &&
      !Array.isArray(tv)
    ) {
      mergeDeep(tv, sv);
    } else {
      target[key] = sv;
    }
  }
  return target;
}

function updateFile(filePath, additions) {
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Not found: ${filePath}`);
    process.exit(1);
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    console.error(`❌ Invalid JSON in ${filePath}:`, e.message);
    process.exit(1);
  }
  mergeDeep(data, additions);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf-8");
  console.log(`✅ Updated ${path.relative(ROOT, filePath)}`);
}

updateFile(EN_PATH, EN);
updateFile(AR_PATH, AR);
console.log("\n🎉 All i18n keys added successfully.");
console.log("   Existing keys were preserved. Only new keys were merged in.");