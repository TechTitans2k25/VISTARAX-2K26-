// Run offline with the existing administrator email and a fresh password.
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
try {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.length < 16 || password.length > 100) throw Error();
  const user = await prisma.user.findUnique({where:{email}});
  if (user?.role !== "ADMIN") throw Error();
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = salt + ":" + crypto.scryptSync(password,salt,64).toString("hex");
  await prisma.$transaction([
    prisma.user.update({where:{id:user.id,role:"ADMIN"},data:{passwordHash}}),
    prisma.session.deleteMany({where:{userId:user.id}}),
    prisma.auditLog.create({data:{actorId:user.id,action:"ADMIN_PASSWORD_ROTATED",targetType:"USER",targetId:user.id}})
  ]);
  console.log("Admin password updated and sessions revoked.");
} catch {
  console.error("Rotation failed. Check the database, existing administrator email and password length.");
  process.exitCode=1;
} finally { await prisma.$disconnect(); }
