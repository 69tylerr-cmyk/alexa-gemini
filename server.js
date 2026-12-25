const express = require("express");
const app = express();

app.use(express.json());

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-2.5-flash";

function alexaResponse(text, shouldEndSession = false) {
return {
version: "1.0",
response: {
outputSpeech: {
type: "PlainText",
text
},
shouldEndSession
}
};
}

app.post("/alexa", async (req, res) => {
try {
const requestType = req.body?.request?.type;

if (requestType === "LaunchRequest") {
  return res.json(
    alexaResponse("أهلًا بك، قل اسأل متبوعًا بسؤالك.", false)
  );
}

if (requestType === "IntentRequest") {
  const intentName = req.body.request.intent?.name;

  if (intentName === "AMAZON.StopIntent" || intentName === "AMAZON.CancelIntent") {
    return res.json(alexaResponse("مع السلامة.", true));
  }

  if (intentName === "AskAIIntent") {
    const query =
      req.body.request.intent?.slots?.query?.value ||
      req.body.request.intent?.slots?.query?.resolutions?.resolutionsPerAuthority?.[0]?.values?.[0]?.value?.name;

    if (!query) {
      return res.json(
        alexaResponse("لم أسمع سؤالك بوضوح، جرّب مرة ثانية.", false)
      );
    }

    if (!GEMINI_API_KEY) {
      return res.json(
        alexaResponse("مفتاح جيميناي غير مضبوط في الخادم.", true)
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);

    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: أجب بالعربية الفصحى المبسطة وبإيجاز مناسب للنطق الصوتي في أقل من ثلاث جمل: ${query}
                }
              ]
            }
          ]
        })
      }
    );

    clearTimeout(timer);

    if (!apiRes.ok) {
      return res.json(
        alexaResponse("تعذر الوصول إلى خدمة جيميناي حاليًا.", true)
      );
    }

    const data = await apiRes.json();
    const answer =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "لم أتمكن من صياغة إجابة الآن.";

    return res.json(alexaResponse(answer, false));
  }
}

return res.json(alexaResponse("تم استلام الطلب.", true));
} catch (err) {
return res.json(
alexaResponse("تأخر الرد من الخادم، حاول بسؤال أقصر.", true)
);
}
});

app.listen(PORT, () => {
console.log(Server running on port ${PORT});
});