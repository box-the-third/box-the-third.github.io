import type { Metadata } from "next";
import CoursesIndex from "@/components/courses/CoursesIndex";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Hands-on build tutorials from Nahiyan Ibn Ershad — real projects, including the dead ends. Starting with a self-hosted social-media automation.",
};

export default function CoursesPage() {
  return <CoursesIndex />;
}
