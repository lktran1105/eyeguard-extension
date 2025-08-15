// EyeGuard background service worker (MV3)

const DEFAULT_SETTINGS = {
	enabled: true,
	proximityEnabled: true,
	breaksEnabled: true,
	breakIntervalMinutes: 20,
	breakDurationSeconds: 20,
	snoozeMinutes: 5,
	proximitySampleSeconds: 2,
	proximityPeriodSeconds: 30,
	sensitivity: 1.5,
	autoStart: true,
	theme: "system"
};

let activeMinutes = 0;
let isBreakInProgress = false;
let snoozedUntilMs = 0;

chrome.runtime.onInstalled.addListener(async () => {
	const { settings } = await chrome.storage.local.get("settings");
	if (!settings) {
		await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
	}
	// Start timers
	ensureBreakTickAlarm();
});

chrome.runtime.onStartup.addListener(() => {
	ensureBreakTickAlarm();
});

function ensureBreakTickAlarm() {
	chrome.alarms.create("eyeguard.break.tick", { periodInMinutes: 1 });
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
	if (alarm.name === "eyeguard.break.tick") {
		await handleBreakTick();
	}
	if (alarm.name === "eyeguard.proximity.sample") {
		await requestProximitySample();
	}
});

async function handleBreakTick() {
	const now = Date.now();
	const { settings = DEFAULT_SETTINGS } = await chrome.storage.local.get("settings");
	if (!settings.enabled || !settings.breaksEnabled) return;
	if (now < snoozedUntilMs) return;

	chrome.idle.queryState(60, async (state) => {
		if (state === "active" && !isBreakInProgress) {
			activeMinutes += 1;
			if (activeMinutes >= settings.breakIntervalMinutes) {
				activeMinutes = 0;
				broadcastMessage({ type: "eyeguard.break.reminder" });
			}
		} else if (state !== "active") {
			activeMinutes = 0;
		}
	});
}

function broadcastMessage(message) {
	chrome.tabs.query({}, (tabs) => {
		tabs.forEach((tab) => {
			if (tab.id) chrome.tabs.sendMessage(tab.id, message).catch(() => {});
		});
	});
}

// Messages from popup/content/offscreen
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
	switch (message?.type) {
		case "eyeguard.request.status": {
			const { settings = DEFAULT_SETTINGS } = await chrome.storage.local.get("settings");
			const minutesRemaining = Math.max(settings.breakIntervalMinutes - activeMinutes, 0);
			sendResponse({
				activeMinutes,
				minutesRemaining,
				isBreakInProgress,
				settings
			});
			return true;
		}
		case "eyeguard.break.start": {
			isBreakInProgress = true;
			broadcastMessage({ type: "eyeguard.break.start", durationSeconds: message?.durationSeconds });
			return;
		}
		case "eyeguard.break.completed": {
			isBreakInProgress = false;
			activeMinutes = 0;
			return;
		}
		case "eyeguard.break.snooze": {
			const { settings = DEFAULT_SETTINGS } = await chrome.storage.local.get("settings");
			snoozedUntilMs = Date.now() + (settings.snoozeMinutes * 60 * 1000);
			activeMinutes = 0;
			return;
		}
		case "eyeguard.settings.update": {
			const { settings = DEFAULT_SETTINGS } = await chrome.storage.local.get("settings");
			const next = { ...settings, ...message?.payload };
			await chrome.storage.local.set({ settings: next });
			if (next.proximityEnabled) ensureProximitySampling(next);
			else cancelProximitySampling();
			return;
		}
		case "eyeguard.proximity.warning": {
			broadcastMessage({ type: "eyeguard.proximity.warning" });
			return;
		}
	}
});

function ensureProximitySampling(settings) {
	// Create an offscreen document if needed and schedule sampling
	ensureOffscreenDocument().then(() => {
		chrome.alarms.create("eyeguard.proximity.sample", { periodInMinutes: (settings?.proximityPeriodSeconds || 30) / 60 });
	});
}

function cancelProximitySampling() {
	chrome.alarms.clear("eyeguard.proximity.sample");
}

async function ensureOffscreenDocument() {
	const existing = await chrome.offscreen.hasDocument?.();
	if (existing) return;
	try {
		await chrome.offscreen.createDocument({
			url: "offscreen.html",
			reasons: [chrome.offscreen.Reason.USER_MEDIA],
			justification: "Eye distance sampling for proximity detection"
		});
	} catch (e) {
		// Some Chrome versions lack hasDocument; try-create guarded
	}
}

async function requestProximitySample() {
	chrome.runtime.sendMessage({ type: "eyeguard.proximity.sample" }).catch(() => {});
} 