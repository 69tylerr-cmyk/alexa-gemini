const express = require('express');
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

async function askGemini(prompt) {
if (!GEMINI_API_KEY) {
return 'مفتاح Gemini غير مضاف في إعدادات السيرفر.';
}

const url = https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY};

try {
const response = await fetch(url, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
contents: [
{
parts: [
{
text: أجب باللغة العربية باختصار شديد ومباشر (جملة إلى جملتين فقط) بدون رموز أو تنسيق ماركداون:\n${prompt}
}
]
}
]
})
});

const data = await response.json();
const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
if (!text) return 'ما قدرت أجيب رد واضح حالياً، جرب تسأل مرة ثانية.';
return text.replace(/[*#_`]/g, '').trim();
} catch (err) {
console.error('Gemini error:', err);
return 'صار خطأ أثناء الاتصال بجيمناي.';
}
}

function alexaResponse(speechText, shouldEndSession = false) {
return {
version: '1.0',
response: {
outputSpeech: {
type: 'PlainText',
text: speechText
},
reprompt: {
outputSpeech: {
type: 'PlainText',
text: 'هل عندك سؤال ثاني؟'
}
},
shouldEndSession
}
};
}

app.get('/', (req, res) => res.send('Alexa Gemini server is running!'));

app.post('/alexa', async (req, res) => {
const reqBody = req.body?.request;
if (!reqBody) return res.json(alexaResponse('طلب غير صالح.', true));

if (reqBody.type === 'LaunchRequest') {
return res.json(alexaResponse('أهلاً! أنا جيمناي، اسألني أي شيء.', false));
}

if (reqBody.type === 'IntentRequest') {
const intentName = reqBody.intent?.name;

if (intentName === 'AskAIIntent') {
  const query = reqBody.intent?.slots?.query?.value;
  if (!query) {
    return res.json(alexaResponse('تفضل، وش سؤالك؟', false));
  }
  const reply = await askGemini(query);
  return res.json(alexaResponse(reply, false));
}

if (intentName === 'AMAZON.HelpIntent') {
  return res.json(alexaResponse('تقدر تسألني أي سؤال، مثل: اسأل ما هي عاصمة السعودية.', false));
}

if (intentName === 'AMAZON.CancelIntent' || intentName === 'AMAZON.StopIntent') {
  return res.json(alexaResponse('مع السلامة!', true));
}
}

return res.json(alexaResponse('ما فهمت عليك، جرب تقول: اسأل وبعدها سؤالك.', false));
});

app.listen(PORT, () => console.log(Server running on port ${PORT}));
