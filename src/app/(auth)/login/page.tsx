import { Suspense } from "react";
import { Welcome } from "./welcome";

export default function LoginPage() {
  return (
    // Welcome reads the URL (error, callbackUrl), so it renders per request.
    <Suspense fallback={<div className="h-dvh" />}>
      <Welcome />
    </Suspense>
  );
}
