import Message from "pebble/message";

export default function setupExport(history) {
    let writable = false;
    let pending = null;

    function send() {
        if (!writable || !pending) return;
        const id = pending.get("ExportId");
        const offset = pending.get("ExportOffset");
        pending = null;
        const response = new Map([["ExportId", id], ["ExportOffset", offset]]);
        const total = history.starts.length;
        if (!Number.isInteger(offset) || offset < 0 || offset > total) {
            response.set("ExportError", "Invalid batch offset.");
        } else {
            const records = [];
            for (let index = offset; index < Math.min(offset + 5, total); index++) {
                records.push([history.starts[index], index < history.durations.length ? history.durations[index] : null]);
            }
            response.set("ExportTotal", total);
            response.set("ExportData", JSON.stringify(records));
        }
        writable = false;
        message.write(response);
    }

    const message = new Message({
        input: 128,
        output: 512,
        keys: ["ExportId", "ExportOffset", "ExportTotal", "ExportData", "ExportError"],
        onReadable() {
            const request = this.read();
            if (!request.has("ExportId") || !request.has("ExportOffset")) return;
            pending = request;
            send();
        },
        onWritable() {
            writable = true;
            send();
        },
        onSuspend() {
            writable = false;
        },
    });
}
