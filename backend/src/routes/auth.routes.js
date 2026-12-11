import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export function registerAuthRoutes(
  app,
  {
    route,
    validate,
    registerSchema,
    loginSchema,
    db,
    jwtSecret,
    authLimiter,
    error,
  },
) {
  app.post(
    "/api/auth/register",
    authLimiter,
    route(async (req, res) => {
      const input = validate(registerSchema, req.body);
      const email = input.email.toLowerCase();
      const hash = await bcrypt.hash(input.password, 12);
      try {
        const row = db
          .prepare(
            "INSERT INTO users(name,email,password_hash) VALUES(?,?,?) RETURNING id,name,email,role",
          )
          .get(input.name, email, hash);
        res.status(201).json({
          user: row,
          token: jwt.sign({ sub: String(row.id) }, jwtSecret, {
            expiresIn: "8h",
          }),
        });
      } catch (e) {
        if (e.code === "ERR_SQLITE_ERROR" && e.message.includes("UNIQUE"))
          throw error(409, "Email already registered");
        throw e;
      }
    }),
  );
  app.post(
    "/api/auth/login",
    authLimiter,
    route(async (req, res) => {
      const input = validate(loginSchema, req.body);
      const user = db
        .prepare("SELECT * FROM users WHERE email=?")
        .get(input.email.toLowerCase());
      if (!user || !(await bcrypt.compare(input.password, user.password_hash)))
        throw error(401, "Invalid credentials");
      const { password_hash, ...safe } = user;
      res.json({
        user: safe,
        token: jwt.sign({ sub: String(user.id) }, jwtSecret, {
          expiresIn: "8h",
        }),
      });
    }),
  );
}
