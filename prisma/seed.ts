import {
  PrismaClient,
  TaskPriority,
  TaskStatus,
  TaskType,
} from "../src/generated/prisma";

const prisma = new PrismaClient();

async function main() {
  const project = await prisma.project.upsert({
    where: { key: "WEB" },
    update: {
      name: "Website Redesign",
      description:
        "End-to-end redesign of the company marketing website, design system, and conversion flows.",
    },
    create: {
      name: "Website Redesign",
      key: "WEB",
      description:
        "End-to-end redesign of the company marketing website, design system, and conversion flows.",
    },
  });

  const tasks = [
    {
      issueKey: "WEB-1",
      title: "Audit legacy analytics events and tag manager triggers",
      description:
        "Inventory all existing Google Tag Manager events and deprecate unused pageview listeners before the new layout launches.",
      status: TaskStatus.BACKLOG,
      priority: TaskPriority.LOW,
      type: TaskType.TASK,
      assigneeName: "Jordan Lee",
      position: 0,
    },
    {
      issueKey: "WEB-2",
      title: "Design interactive customer case study carousel",
      description:
        "Create responsive story cards with video preview thumbnails and keyboard-accessible carousel controls.",
      status: TaskStatus.BACKLOG,
      priority: TaskPriority.MEDIUM,
      type: TaskType.STORY,
      assigneeName: "Maya Lin",
      position: 1,
    },
    {
      issueKey: "WEB-3",
      title: "Implement responsive mega-menu navigation",
      description:
        "Build accessible multi-column dropdown navigation for desktop and slide-over drawer menu for mobile viewports.",
      status: TaskStatus.TODO,
      priority: TaskPriority.HIGH,
      type: TaskType.STORY,
      assigneeName: "Alex Rivera",
      position: 0,
    },
    {
      issueKey: "WEB-4",
      title: "Fix CLS layout shift on hero banner image load",
      description:
        "Hero banner lacks explicit aspect-ratio container, causing a 0.24 CLS spike on slow 3G connections.",
      status: TaskStatus.TODO,
      priority: TaskPriority.URGENT,
      type: TaskType.BUG,
      assigneeName: "Samira Patel",
      position: 1,
    },
    {
      issueKey: "WEB-5",
      title: "Build pricing tier comparison matrix and annual toggle",
      description:
        "Add monthly/annual billing toggle with animated savings badge and sticky feature comparison header.",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      type: TaskType.STORY,
      assigneeName: "Maya Lin",
      position: 0,
    },
    {
      issueKey: "WEB-6",
      title: "Resolve Safari flexbox overflow on testimonial grid",
      description:
        "Cards overflow horizontally on Safari 17 when long company names are rendered without min-width: 0.",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.MEDIUM,
      type: TaskType.BUG,
      assigneeName: "Alex Rivera",
      position: 1,
    },
    {
      issueKey: "WEB-7",
      title: "Set up Lighthouse CI performance budget checks",
      description:
        "Configure automated Lighthouse assertions on pull requests for LCP <= 2.5s and accessibility score >= 95.",
      status: TaskStatus.IN_REVIEW,
      priority: TaskPriority.MEDIUM,
      type: TaskType.TASK,
      assigneeName: "Jordan Lee",
      position: 0,
    },
    {
      issueKey: "WEB-8",
      title: "Establish typography scale and color tokens in Tailwind",
      description:
        "Define brand palette, semantic surface tokens, and fluid heading scale in globals.css.",
      status: TaskStatus.DONE,
      priority: TaskPriority.HIGH,
      type: TaskType.TASK,
      assigneeName: "Samira Patel",
      position: 0,
    },
  ];

  for (const task of tasks) {
    await prisma.task.upsert({
      where: { issueKey: task.issueKey },
      update: {
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        type: task.type,
        assigneeName: task.assigneeName,
        position: task.position,
        projectId: project.id,
      },
      create: {
        ...task,
        projectId: project.id,
      },
    });
  }

  console.log(
    `Seeded project "${project.name}" (${project.key}) with ${tasks.length} tasks.`
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
