const statusBar = document.getElementById("statusBar");
const responseBody = document.getElementById("responseBody");
const curlExample = document.getElementById("curlExample");
const form = document.getElementById("queryForm");
const optionsBtn = document.getElementById("optionsBtn");

const parseNumberList = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.split(",").map((part) => Number(part.trim())).filter(Number.isFinite);
};

const buildPayload = () => {
  const tenantId = document.getElementById("tenantId").value;
  const organizationIds = parseNumberList(document.getElementById("organizationIds").value);
  const locationIds = parseNumberList(document.getElementById("locationIds").value);
  const regionIds = parseNumberList(document.getElementById("regionIds").value);
  const assetTypes = document
    .getElementById("assetTypes")
    .value.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const serialNumber = document.getElementById("serialNumber").value.trim();
  const limit = Number(document.getElementById("limit").value);

  const payload = {
    rls: {
      tenantId,
      ...(organizationIds?.length ? { organizationIds } : {}),
      ...(locationIds?.length ? { locationIds } : {}),
    },
    filter: {
      dateRange: {
        start: document.getElementById("dateStart").value,
        end: document.getElementById("dateEnd").value,
      },
      ...(regionIds?.length ? { regionIds } : {}),
      ...(assetTypes.length ? { assetTypes } : {}),
      ...(serialNumber ? { serialNumber } : {}),
      ...(Number.isFinite(limit) && limit > 0 ? { limit } : {}),
    },
  };

  return payload;
};

const renderCurl = (payload) => {
  const json = JSON.stringify(payload, null, 2);
  curlExample.textContent = `curl -X OPTIONS http://localhost:3000/metrics -i

curl -X QUERY http://localhost:3000/metrics \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(payload)}'`;
};

const setStatus = (message, tone = "") => {
  statusBar.textContent = message;
  statusBar.className = `status-bar${tone ? ` is-${tone}` : ""}`;
};

const showResponse = (response, data) => {
  const allow = response.headers.get("allow");
  const acceptQuery = response.headers.get("accept-query");
  const headerLines = [
    `HTTP ${response.status} ${response.statusText}`,
    allow ? `Allow: ${allow}` : null,
    acceptQuery ? `Accept-Query: ${acceptQuery}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  responseBody.textContent = `${headerLines}\n\n${JSON.stringify(data, null, 2)}`;
  setStatus(`${response.status} ${response.statusText}`, response.ok ? "ok" : "warn");
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = buildPayload();
  renderCurl(payload);
  setStatus("QUERY 送信中…");

  try {
    const response = await fetch("/metrics", {
      method: "QUERY",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = response.status === 204 ? null : await response.json();
    showResponse(response, data);
  } catch (error) {
    setStatus(`エラー: ${error.message}`, "warn");
    responseBody.textContent = String(error);
  }
});

optionsBtn.addEventListener("click", async () => {
  setStatus("OPTIONS 送信中…");

  try {
    const response = await fetch("/metrics", { method: "OPTIONS" });
    const data = response.status === 204 ? { message: "No Content" } : await response.json();
    showResponse(response, data);
  } catch (error) {
    setStatus(`エラー: ${error.message}`, "warn");
    responseBody.textContent = String(error);
  }
});

renderCurl(buildPayload());
