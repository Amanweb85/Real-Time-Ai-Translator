const express = require('express');
require('dotenv').config();
const { GoogleGenerativeAI } = require("@google/generative-ai");
const cors = require('cors');
require('dotenv').config();

// Loading API key from environment variables
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');



const app = express();
const port = process.env.PORT;

// Middleware
app.use(cors());
app.use(express.json());

// Translation endpoint
app.post('/translate', async (req, res) => {
    const { text, targetLanguage } = req.body;
    if (!text || !targetLanguage) {
        return res.status(400).json({ error: 'Missing text or targetLanguage' });
    }

    console.log(targetLanguage)
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-05-20" });

        // Construct the prompt for translation
        const prompt = `Translate the following English text into ${targetLanguage}:\n\n"${text}"give only translated text and not anything else`;

        const result = await model.generateContent(prompt);
        const response = result.response;
        const translatedText = response.text();
        console.log(targetLanguage, text, translatedText)

        res.json({ translatedText });
    } catch (error) {
        console.error('Gemini API Error:', error);
        res.status(500).json({ error: 'Failed to get translation from API.' });
    }
});

app.listen(port, () => {
    console.log(`Translation backend listening at http://localhost:${port}`);
});
