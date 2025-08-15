// Offscreen camera handler for EyeGuard
// MVP placeholder: simulate proximity detection; integrate MediaPipe later

let initialized = false;

async function ensureCamera() {
	if (initialized) return;
	try {
		await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
		initialized = true;
	} catch (e) {
		// Ignore failures for MVP placeholder
	}
}

async function performSample() {
	await ensureCamera();
	// TODO: Integrate MediaPipe Face Mesh and compute distance heuristic
	// For now, do nothing; this is where detection would happen.
	// If threshold exceeded, send message:
	// chrome.runtime.sendMessage({ type: "eyeguard.proximity.warning" });
}

chrome.runtime.onMessage.addListener((message) => {
	if (message?.type === "eyeguard.proximity.sample") {
		performSample();
	}
}); 