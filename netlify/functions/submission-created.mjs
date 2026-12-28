import { connectLambda, getStore } from "@netlify/blobs";
// Netlify runs this after each verified form submission.
export const handler = async (event) => {
  connectLambda(event);
  const { payload } = JSON.parse(event.body);
  if (payload.form_name && payload.form_name !== "registration") return { statusCode: 200 };
  await getStore("registrations").setJSON(payload.id || String(Date.now()), { date: payload.created_at, data: payload.data });
  return { statusCode: 200 };
};
