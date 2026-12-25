const express = require("express");
const app = express();

app.use(express.json());

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-2.5-flash";

function alexaResponse(text, shouldEndSession) {
return {
version: "1.0",
response: {
outputSpeech: {
type: "PlainText",
text: text
},
shouldEndSession: Boolean(shouldEndSession)
}
};
}

app.get("/", function (req, res) {
res.status(200).send("OK");
});

app.post("/alexa", async function (req, res) {
try {
const body = req.body || {};
const request = body.request || {};
const requestType = request.type;

if (requestType === "LaunchRequest") {
  return res.json(
    alexaResponse(
      "\u0623\u0647\u0644\u064b\u0627 \u0628\u0643\u060c \u0642\u0644 \u0627\u0633\u0623\u0644 \u0645\u062a\u0628\u0648\u0639\u064b\u0627 \u0628\u0633\u0624\u0627\u0644\u0643.",
      false
    )
  );
}

if (requestType === "IntentRequest") {
  const intent = request.intent || {};
  const intentName = intent.name;

  if (intentName === "AMAZON.StopIntent" || intentName === "AMAZON.CancelIntent") {
    return res.json(
      alexaResponse("\u0645\u0639 \u0627\u0644\u0633\u0644\u0627\u0645\u0629.", true)
    );
  }

  if (intentName === "AskAIIntent") {
    const slots = intent.slots || {};
    const querySlot = slots.query || {};
    const resolutions =
      querySlot.resolutions &&
      querySlot.resolutions.resolutionsPerAuthority &&
      querySlot.resolutions.resolutionsPerAuthority[0] &&
      querySlot.resolutions.resolutionsPerAuthority[0].values &&
      querySlot.resolutions.resolutionsPerAuthority[0].values[0] &&
      querySlot.resolutions.resolutionsPerAuthority[0].values[0].value
        ? querySlot.resolutions.resolutionsPerAuthority[0].values[0].value.name
        : null;

    const query = querySlot.value || resolutions;

    if (!query) {
      return res.json(
        alexaResponse(
          "\u0644\u0645 \u0623\u0633\u0645\u0639 \u0633\u0624\u0627\u0644\u0643 \u0628\u0648\u0636\u0648\u062d\u060c \u062c\u0631\u0651\u0628 \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629.",
          false
        )
      );
    }

    if (!GEMINI_API_KEY) {
      return res.json(
        alexaResponse(
          "\u0645\u0641\u062a\u0627\u062d \u062c\u064a\u0645\u064a\u0646\u0627\u064a \u063a\u064a\u0631 \u0645\u0636\u0628\u0648\u0637 \u0641\u064a \u0627\u0644\u062e\u0627\u062f\u0645.",
          true
        )
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(function () {
      controller.abort();
    }, 6500);

    const promptText =
      "Answer in simple Arabic suitable for voice output in fewer than three short sentences: " +
      String(query);

    const endpoint =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      MODEL +
      ":generateContent?key=" +
      encodeURIComponent(GEMINI_API_KEY);

    const apiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }]
      })
    });

    clearTimeout(timer);

    if (!apiRes.ok) {
      return res.json(
        alexaResponse(
          "\u062a\u0639\u0630\u0631 \u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u062e\u062f\u0645\u0629 \u062c\u064a\u0645\u064a\u0646\u0627\u064a \u062d\u0627\u0644\u064a\u064b\u0627.",
          true
        )
      );
    }

    const data = await apiRes.json();
    const parts =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts
        ? data.candidates[0].content.parts
        : [];

    const rawAnswer = parts[0] && parts[0].text ? String(parts[0].text).trim() : "";
    const answer =
      rawAnswer ||
      "\u0644\u0645 \u0623\u062a\u0645\u0643\u0646 \u0645\u0646 \u0635\u064a\u0627\u063a\u0629 \u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0622\u0646.";

    return res.json(alexaResponse(answer, false));
  }
}
return res.json(
  alexaResponse("\u062a\u0645 \u0627\u0633\u062a\u0644\u0627\u0645 \u0627\u0644\u0637\u0644\u0628.", true)
);
} catch (err) {
return res.json(
alexaResponse(
"\u062a\u0623\u062e\u0631 \u0627\u0644\u0631\u062f \u0645\u0646 \u0627\u0644\u062e\u0627\u062f\u0645\u060c \u062d\u0627\u0648\u0644 \u0628\u0633\u0624\u0627\u0644 \u0623\u0642\u0635\u0631.",
true
)
);
}
});

app.listen(PORT, function () {
console.log("Server running on port " + PORT);
});
