import React, { Suspense } from "react";
import { ForumView } from "@/client/presentation/views/user/forum";

export default function UserForumPage(): React.ReactElement {
  return (
    <Suspense fallback={null}>
      <ForumView />
    </Suspense>
  );
}
