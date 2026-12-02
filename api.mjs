/************************************************************
 NETLIFY API FUNCTION
 CONNECTS QR SCANNER TO GOOGLE APPS SCRIPT
************************************************************/

export default async function handler(request) {

  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  if (request.method !== "POST") {

    return new Response(
      JSON.stringify({
        success: false,
        message: "Method not allowed."
      }),
      {
        status: 405,
        headers
      }
    );

  }

  try {

    const scriptUrl =
      Netlify.env.get("GOOGLE_SCRIPT_URL");

    const secret =
      Netlify.env.get("GOOGLE_API_SECRET");

    if (!scriptUrl || !secret) {

      return new Response(
        JSON.stringify({
          success: false,
          message:
            "Backend environment variables are missing."
        }),
        {
          status: 500,
          headers
        }
      );

    }

    const requestData = await request.json();

    const allowedActions = [
      "dashboard",
      "lookup",
      "record"
    ];

    if (
      !requestData ||
      !allowedActions.includes(requestData.action)
    ) {

      return new Response(
        JSON.stringify({
          success: false,
          message: "Invalid action."
        }),
        {
          status: 400,
          headers
        }
      );

    }

    const payload = {

      action: requestData.action,

      qrText: String(
        requestData.qrText || ""
      ).slice(0, 2048),

      employeeId: String(
        requestData.employeeId || ""
      ).slice(0, 200),

      secret: secret

    };

    const response = await fetch(
      scriptUrl,
      {
        method: "POST",

        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },

        body: JSON.stringify(payload),

        redirect: "follow",

        signal: AbortSignal.timeout(25000)
      }
    );

    const text = await response.text();

    if (!response.ok) {

      throw new Error(
        "Google Apps Script returned HTTP " +
        response.status
      );

    }

    let result;

    try {

      result = JSON.parse(text);

    } catch (error) {

      throw new Error(
        "Invalid Google Apps Script response. Check deployment access and URL."
      );

    }

    return new Response(
      JSON.stringify(result),
      {
        status: 200,
        headers
      }
    );

  } catch (error) {

    console.error(
      "Backend request failed:",
      error.message
    );

    return new Response(
      JSON.stringify({
        success: false,
        message:
          "Unable to contact attendance backend. Check deployment and server configuration."
      }),
      {
        status: 502,
        headers
      }
    );

  }

}