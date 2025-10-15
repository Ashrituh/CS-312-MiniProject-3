import pkg from "pg";
const { Pool } = pkg;

export const pool = new Pool({
  user: "user_ash",         
  host: "localhost",        
  database: "db_blogweb",
  password: "Ashrituh@123", 
  port: 5432,               
});

pool.connect()
  .then(() => console.log("DB Connected Successfully"))
  .catch((err) => console.error("DB Connection Error:", err));
