import { TaskPriority, TaskStatus, TaskType } from "@/generated/prisma";
import { z } from "zod";

export const taskStatusSchema = z.nativeEnum(TaskStatus);
export const taskPrioritySchema = z.nativeEnum(TaskPriority);
export const taskTypeSchema = z.nativeEnum(TaskType);

const optionalTrimmedString = z
  .string()
  .trim()
  .transform((val) => (val.length === 0 ? null : val))
  .nullable()
  .optional();

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Project name is required")
    .max(100, "Project name must be 100 characters or fewer"),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z][A-Z0-9]{1,9}$/,
      "Project key must be 2–10 uppercase alphanumeric characters starting with a letter"
    ),
  description: optionalTrimmedString,
});

export const taskQuerySchema = z.object({
  projectId: z.string().trim().min(1).optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  search: z.string().trim().min(1).optional(),
});

export const createTaskSchema = z.object({
  projectId: z.string().trim().min(1, "projectId is required"),
  title: z
    .string()
    .trim()
    .min(1, "Task title is required")
    .max(200, "Task title must be 200 characters or fewer"),
  description: optionalTrimmedString,
  status: taskStatusSchema.default(TaskStatus.BACKLOG),
  priority: taskPrioritySchema.default(TaskPriority.MEDIUM),
  type: taskTypeSchema.default(TaskType.TASK),
  assigneeName: optionalTrimmedString,
  position: z.number().int().min(0).optional(),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Task title cannot be empty")
      .max(200, "Task title must be 200 characters or fewer")
      .optional(),
    description: optionalTrimmedString,
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    type: taskTypeSchema.optional(),
    assigneeName: optionalTrimmedString,
    position: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });
