import express from "express";
import bodyParser from "body-parser";
import pkg from "pg"; 
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pkg;

const app = express();
const port = 3000;


const db = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});


app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public")); 
app.set("view engine", "ejs"); 

let totalCorrect = 0;
let currentQuestion = null;


async function nextQuestion() {
  try {
    const result = await db.query(
      "SELECT country, capital FROM capitals ORDER BY RANDOM() LIMIT 1"
    );

    if (result.rows.length === 0) {
      console.log("❌ No rows in capitals table!");
      currentQuestion = { country: "No Data", capital: "None" };
      return;
    }

    currentQuestion = result.rows[0];
  } catch (err) {
    console.error("Error fetching random question:", err);
    currentQuestion = { country: "Error", capital: "" };
  }
}

app.get("/", async (req, res) => {
  totalCorrect = 0;
  await nextQuestion();

  if (!currentQuestion) {
    currentQuestion = { country: "Loading...", capital: "" };
  }

  res.render("index", {
    question: currentQuestion,
    wasCorrect: null,
    totalScore: totalCorrect,
  });
});

app.post("/submit", async (req, res) => {
  const userAnswer = (req.body.answer || "").trim().toLowerCase();

  if (!currentQuestion || !currentQuestion.capital) {
    console.log("currentQuestion NULL during submit — reloading...");
    await nextQuestion();
    return res.redirect("/");
  }

  const correctAnswer = currentQuestion.capital.toLowerCase();
  const isCorrect = userAnswer === correctAnswer;

  if (isCorrect) totalCorrect++;

  await nextQuestion();

  res.render("index", {
    question: currentQuestion,
    wasCorrect: isCorrect,
    totalScore: totalCorrect,
  });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
