import express from "express";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import md5 from "md5";
import { pool } from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: "secret_key_blogapp",
    resave: false,
    saveUninitialized: false,
  })
);

const categories = [
  "General",
  "Tech",
  "Lifestyle",
  "Education",
  "Travel",
  "Food",
  "Sports",
  "Other",
];

app.use((req, res, next) => {
  res.locals.user = req.session.user;
  next();
});

// HOME PAGE
app.get("/", async (req, res) => {
  try {
    const category = req.query.category;
    let query = "SELECT * FROM blogs";
    const values = [];

    if (category && category !== "all") {
      query += " WHERE category = $1";
      values.push(category);
    }

    query += " ORDER BY updatedat DESC";
    const result = await pool.query(query, values);

    res.render("index", {
      blogs: result.rows,
      categories,
      selectedCategory: category || "all",
    });
  } catch (err) {
    console.error("Error fetching blogs:", err);
    res.status(500).send("Database Error");
  }
});

// CREATE BLOG
app.get("/new", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  res.render("new", { categories });
});

app.post("/blogs", async (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  const { title, content, category } = req.body;
  const creator_user_id = req.session.user.user_id;
  const creator_name = req.session.user.name;

  try {
    await pool.query(
      `INSERT INTO blogs (creator_user_id, creator_name, title, content, category, date_created, updatedat)
       VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, NOW())`,
      [creator_user_id, creator_name, title, content, category]
    );
    res.redirect("/");
  } catch (err) {
    console.error("Error adding blog:", err);
    res.status(500).send("Database Error");
  }
});

// EDIT BLOG
// EDIT BLOG PAGE
app.get("/edit/:id", async (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  const blogId = req.params.id;
  const result = await pool.query("SELECT * FROM blogs WHERE blog_id = $1", [blogId]);
  const blog = result.rows[0];

  if (!blog) return res.redirect("/");

  if (String(blog.creator_user_id) !== String(req.session.user.user_id)) {
    return res.send(`
      <script>
        alert("⚠️ You can only edit your own posts!");
        window.location.href = "/";
      </script>
    `);
  }

  res.render("edit", { blog, categories });
});

// UPDATE BLOG
app.post("/edit/:id", async (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  const { title, content, category } = req.body;
  const blogId = req.params.id;

  try {
    const result = await pool.query("SELECT * FROM blogs WHERE blog_id = $1", [blogId]);
    const blog = result.rows[0];

    if (!blog) return res.redirect("/");

    if (String(blog.creator_user_id) !== String(req.session.user.user_id)) {
      return res.send(`
        <script>
          alert("⚠️ You can only update your own posts!");
          window.location.href = "/";
        </script>
      `);
    }

    await pool.query(
      "UPDATE blogs SET title=$1, content=$2, category=$3, updatedat=NOW() WHERE blog_id=$4",
      [title, content, category, blogId]
    );

    res.send(`
      <script>
        alert("✅ Blog updated successfully!");
        window.location.href = "/";
      </script>
    `);
  } catch (err) {
    console.error("Error updating blog:", err);
    res.status(500).send("Database Error");
  }
});

// DELETE BLOG
app.post("/delete/:id", async (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  const blogId = req.params.id;

  try {
    const result = await pool.query("SELECT * FROM blogs WHERE blog_id=$1", [blogId]);
    const blog = result.rows[0];

    if (!blog) return res.redirect("/");

    if (String(blog.creator_user_id) !== String(req.session.user.user_id)) {
      return res.send(`
        <script>
          alert("⚠️ You can only delete your own posts!");
          window.location.href = "/";
        </script>
      `);
    }

    await pool.query("DELETE FROM blogs WHERE blog_id=$1", [blogId]);

    res.send(`
      <script>
        alert("🗑 Blog deleted successfully!");
        window.location.href = "/";
      </script>
    `);
  } catch (err) {
    console.error("Error deleting blog:", err);
    res.status(500).send("Database Error");
  }
});


// SINGLE BLOG
app.get("/blog/:id", async (req, res) => {
  const blogId = req.params.id;
  const result = await pool.query("SELECT * FROM blogs WHERE blog_id=$1", [blogId]);
  const blog = result.rows[0];
  if (!blog) return res.redirect("/");
  res.render("blog", { blog });
});

// SIGNUP
app.get("/signup", (req, res) => {
  res.render("signup");
});

app.post("/signup", async (req, res) => {
  const { user_id, name, password } = req.body;
  const hashedPassword = md5(password);

  try {
    await pool.query(
      "INSERT INTO users (user_id, name, password) VALUES ($1, $2, $3)",
      [user_id, name, hashedPassword]
    );
    res.redirect("/login");
  } catch (err) {
    console.error("Error signing up:", err);
    res.send("Signup failed. Try again.");
  }
});

// LOGIN
app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/login", async (req, res) => {
  const { user_id, password } = req.body;
  const hashedPassword = md5(password);

  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE user_id=$1 AND password=$2",
      [user_id, hashedPassword]
    );

    if (result.rows.length > 0) {
      req.session.user = result.rows[0];
      res.redirect("/");
    } else {
      res.send("Invalid credentials. Try again.");
    }
  } catch (err) {
    console.error("Error logging in:", err);
    res.status(500).send("Database Error");
  }
});

// LOGOUT
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

// ACCOUNT PAGE
app.get("/account", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  res.render("account", { user: req.session.user });
});

app.post("/account", async (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  const { new_user_id, new_password } = req.body;
  const hashed = md5(new_password);

  try {
    await pool.query(
      "UPDATE users SET user_id=$1, password=$2 WHERE user_id=$3",
      [new_user_id, hashed, req.session.user.user_id]
    );
    req.session.destroy(() => res.redirect("/login"));
  } catch (err) {
    console.error("Error updating account:", err);
    res.status(500).send("Database Error");
  }
});

app.use((req, res) => res.redirect("/"));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
