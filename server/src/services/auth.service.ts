import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../config/database";

interface RegisterInput {
  email: string;
  username: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
}

function generateTokens(user: { id: string; email: string; username: string }) {
  const accessToken = jwt.sign(user, process.env.JWT_SECRET!, {
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
  });

  const refreshToken = jwt.sign({ id: user.id }, process.env.JWT_REFRESH_SECRET!, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  });

  return { accessToken, refreshToken };
}

export async function register(input: RegisterInput) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { username: input.username }],
    },
  });

  if (existingUser) {
    throw new Error(existingUser.email === input.email ? "Email already registered" : "Username already taken");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      username: input.username,
      passwordHash,
    },
    select: { id: true, email: true, username: true, avatar: true },
  });

  const tokens = generateTokens(user);

  return { user, ...tokens };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, email: true, username: true, avatar: true, passwordHash: true },
  });

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);

  if (!isPasswordValid) {
    throw new Error("Invalid email or password");
  }

  const { passwordHash, ...userWithoutPassword } = user;
  const tokens = generateTokens(userWithoutPassword);

  return { user: userWithoutPassword, ...tokens };
}

export async function refreshToken(token: string) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as { id: string };

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, username: true, avatar: true },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const tokens = generateTokens(user);
    return { user, ...tokens };
  } catch {
    throw new Error("Invalid refresh token");
  }
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, username: true, avatar: true, status: true, lastSeen: true },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user;
}

export async function searchUsers(query: string, currentUserId: string) {
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { username: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
      ],
      id: { not: currentUserId },
    },
    select: { id: true, email: true, username: true, avatar: true, status: true },
    take: 20,
  });

  return users;
}
