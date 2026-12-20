import { CoursePlayerView } from "@/components/course-player-view";

export default async function TeacherCoursePreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CoursePlayerView courseId={id} previewMode />;
}
