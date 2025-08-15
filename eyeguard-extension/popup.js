async function getStatus() {
	return await chrome.runtime.sendMessage({ type: "eyeguard.request.status" });
}

function setToggle(id, checked) {
	const el = document.getElementById(id);
	el.checked = !!checked;
}

function wireToggles(settings) {
	document.getElementById("toggle-proximity").addEventListener("change", async (e) => {
		await chrome.runtime.sendMessage({ type: "eyeguard.settings.update", payload: { proximityEnabled: e.target.checked } });
	});
	document.getElementById("toggle-breaks").addEventListener("change", async (e) => {
		await chrome.runtime.sendMessage({ type: "eyeguard.settings.update", payload: { breaksEnabled: e.target.checked } });
	});
	
	document.getElementById("btn-break-now").addEventListener("click", async () => {
		const durationSeconds = (settings?.breakDurationSeconds ?? 20);
		await chrome.runtime.sendMessage({ type: "eyeguard.break.start", durationSeconds });
	});

	document.getElementById("btn-settings").addEventListener("click", () => chrome.runtime.openOptionsPage());
}

async function init() {
	const status = await getStatus();
	setToggle("toggle-proximity", status?.settings?.proximityEnabled);
	setToggle("toggle-breaks", status?.settings?.breaksEnabled);
	document.getElementById("next-break").innerText = `Next break in ${status?.minutesRemaining ?? "--"} min`;
	wireToggles(status?.settings || {});
}

document.addEventListener("DOMContentLoaded", init); 