const DEFAULTS = {
	enabled: true,
	autoStart: true,
	theme: "system",
	proximityEnabled: true,
	sensitivity: 1.5,
	proximityPeriodSeconds: 30,
	breaksEnabled: true,
	breakIntervalMinutes: 20,
	breakDurationSeconds: 20,
	snoozeMinutes: 5
};

async function loadSettings() {
	const { settings } = await chrome.storage.local.get("settings");
	return settings || DEFAULTS;
}

function populateForm(s) {
	document.getElementById("enabled").checked = s.enabled;
	document.getElementById("autoStart").checked = s.autoStart;
	document.getElementById("theme").value = s.theme;
	document.getElementById("proximityEnabled").checked = s.proximityEnabled;
	document.getElementById("sensitivity").value = s.sensitivity;
	document.getElementById("proximityPeriodSeconds").value = s.proximityPeriodSeconds;
	document.getElementById("breaksEnabled").checked = s.breaksEnabled;
	document.getElementById("breakIntervalMinutes").value = s.breakIntervalMinutes;
	document.getElementById("breakDurationSeconds").value = s.breakDurationSeconds;
	document.getElementById("snoozeMinutes").value = s.snoozeMinutes;
}

function readForm() {
	return {
		enabled: document.getElementById("enabled").checked,
		autoStart: document.getElementById("autoStart").checked,
		theme: document.getElementById("theme").value,
		proximityEnabled: document.getElementById("proximityEnabled").checked,
		sensitivity: Number(document.getElementById("sensitivity").value),
		proximityPeriodSeconds: Number(document.getElementById("proximityPeriodSeconds").value),
		breaksEnabled: document.getElementById("breaksEnabled").checked,
		breakIntervalMinutes: Number(document.getElementById("breakIntervalMinutes").value),
		breakDurationSeconds: Number(document.getElementById("breakDurationSeconds").value),
		snoozeMinutes: Number(document.getElementById("snoozeMinutes").value)
	};
}

async function saveSettings() {
	const payload = readForm();
	await chrome.storage.local.set({ settings: payload });
	await chrome.runtime.sendMessage({ type: "eyeguard.settings.update", payload });
}

document.getElementById("save").addEventListener("click", saveSettings);

document.getElementById("reset").addEventListener("click", async () => {
	populateForm(DEFAULTS);
	await chrome.storage.local.set({ settings: DEFAULTS });
	await chrome.runtime.sendMessage({ type: "eyeguard.settings.update", payload: DEFAULTS });
});

(async function init() {
	populateForm(await loadSettings());
})(); 