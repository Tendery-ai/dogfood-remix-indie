import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import {
  Form,
  isRouteErrorResponse,
  Link,
  useActionData,
  useLoaderData,
  useRouteError,
} from "@remix-run/react";
import { useEffect, useRef } from "react";
import invariant from "tiny-invariant";

import { deleteNote, getNote } from "~/models/note.server";
import { requireUserId } from "~/session.server";

export const loader = async ({ params, request }: LoaderFunctionArgs) => {
  const userId = await requireUserId(request);
  invariant(params.noteId, "noteId not found");

  const note = await getNote({ id: params.noteId, userId });
  if (!note) {
    throw new Response("Not Found", { status: 404 });
  }
  return json({ note });
};

export const action = async ({ params, request }: ActionFunctionArgs) => {
  const userId = await requireUserId(request);
  invariant(params.noteId, "noteId not found");

  const formData = await request.formData();
  if (formData.get("intent") !== "confirm-delete") {
    return json({ confirmDelete: true });
  }

  await deleteNote({ id: params.noteId, userId });

  return redirect("/notes");
};

export default function NoteDetailsPage() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const cancelRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (actionData?.confirmDelete) {
      cancelRef.current?.focus();
    }
  }, [actionData]);

  return (
    <div>
      <h3 className="text-2xl font-bold">{data.note.title}</h3>
      <p className="py-6">{data.note.body}</p>
      <hr className="my-4" />
      {actionData?.confirmDelete ? (
        <div role="group" aria-labelledby="confirm-delete-question">
          <p id="confirm-delete-question" className="mb-4">
            Delete this note? This can&apos;t be undone.
          </p>
          <div className="flex gap-2">
            <Link
              ref={cancelRef}
              to="."
              className="rounded bg-gray-200 px-4 py-2 hover:bg-gray-300 focus:bg-gray-300"
            >
              Cancel
            </Link>
            <Form method="post">
              <button
                type="submit"
                name="intent"
                value="confirm-delete"
                className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 focus:bg-red-500"
              >
                Yes, delete
              </button>
            </Form>
          </div>
        </div>
      ) : (
        <Form method="post">
          <button
            type="submit"
            className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 focus:bg-blue-400"
          >
            Delete
          </button>
        </Form>
      )}
    </div>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();

  if (error instanceof Error) {
    return <div>An unexpected error occurred: {error.message}</div>;
  }

  if (!isRouteErrorResponse(error)) {
    return <h1>Unknown Error</h1>;
  }

  if (error.status === 404) {
    return <div>Note not found</div>;
  }

  return <div>An unexpected error occurred: {error.statusText}</div>;
}
