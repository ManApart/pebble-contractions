var STORE_KEY = "contractionsExport";
var transfer = null;
var timer = null;
var error = "";

function stopTimer() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
}

function fail(message) {
    stopTimer();
    transfer = null;
    error = message;
    publishStatus();
}

function requestBatch() {
    stopTimer();
    var request = {ExportId: transfer.id, ExportOffset: transfer.starts.length};
    timer = setTimeout(function () {
        fail("Watch did not respond. Keep Contractions open on the connected watch and try again.");
    }, 15000);
    Pebble.sendAppMessage(request, function () {}, function () {
        if (!transfer || transfer.id !== request.ExportId || transfer.starts.length !== request.ExportOffset) return;
        fail("Could not request records from the watch. Try exporting again.");
    });
}

function savedExport() {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "null");
}

function exportStatus() {
    return {
        type: "exportStatus",
        exporting: !!transfer,
        received: transfer ? transfer.starts.length : 0,
        total: transfer ? transfer.total : null,
        error: error,
        saved: transfer ? null : savedExport(),
    };
}

function publishStatus() {
    Pebble.sendConfigMessage(exportStatus());
}

Pebble.addEventListener("configmessage", function (event) {
    var request = event.data || {};
    if (request.type === "export") {
        if (!transfer) {
            error = "";
            transfer = {id: Math.floor(Math.random() * 2147483647), starts: [], durations: [], total: null};
            requestBatch();
        }
        event.respond({exporting: true});
    } else if (request.type === "clear") {
        if (transfer) {
            event.respond({error: "Wait for the export to finish before clearing."});
            return;
        }
        error = "";
        try {
            localStorage.removeItem(STORE_KEY);
            event.respond({ok: true});
        } catch (exception) {
            event.respond({error: "Could not clear phone export: " + exception.message});
        }
    } else if (request.type === "status") {
        event.respond(exportStatus());
    } else {
        event.respond({error: "Unknown request"});
    }
});

Pebble.addEventListener("appmessage", function (event) {
    var packet = event.payload || {};
    if (!transfer || packet.ExportId !== transfer.id || packet.ExportOffset !== transfer.starts.length) return;
    if (packet.ExportError) {
        fail(packet.ExportError);
        return;
    }
    try {
        var records = JSON.parse(packet.ExportData);
        var total = packet.ExportTotal;
        if (transfer.starts.length + records.length > total
            || (!records.length && transfer.starts.length < total)) throw new Error("Invalid batch");
        stopTimer();
        transfer.total = total;
        records.forEach(function (record) {
            transfer.starts.push(record[0]);
            if (record[1] !== null) transfer.durations.push(record[1]);
        });
        if (transfer.starts.length === total) {
            localStorage.setItem(STORE_KEY, JSON.stringify({
                starts: transfer.starts, durations: transfer.durations, exportedAt: Date.now(),
            }));
            transfer = null;
        } else {
            requestBatch();
        }
        publishStatus();
    } catch (exception) {
        fail("Export failed: " + exception.message);
    }
});
