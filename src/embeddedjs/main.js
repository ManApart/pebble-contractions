import {} from "piu/MC";
import Button from "pebble/button";
import Contractions from "./contractions";

const history = new Contractions();
const background = new Skin({fill: "black"});
const divider = new Skin({fill: "gray"});
const captionStyle = new Style({
    font: "bold 14px Gothic", color: "silver", horizontal: "center",
});
const statusStyle = new Style({
    font: "bold 18px Gothic", color: "white", horizontal: "center",
});
const timerStyle = new Style({
    font: "42px Leco", color: "white", horizontal: "center",
});
const timeStyle = new Style({
    font: "bold 24px Gothic", color: "white", horizontal: "center",
});

const status = new Label(null, {
    left: 8, right: 8, top: 0, height: 26, style: statusStyle,
});
const timer = new Label(null, {
    left: 0, right: 0, top: 30, height: 58, style: timerStyle,
});
const currentTime = new Label(null, {
    left: 0, right: 0, top: 12, height: 30, style: timeStyle,
});
const lastEndTime = new Label(null, {
    left: 0, width: 78, bottom: 0, height: 30, style: timeStyle,
});
const lastDuration = new Label(null, {
    right: 0, width: 78, bottom: 0, height: 30, style: timeStyle,
});

const application = new Application(null, {
    skin: background,
    displayListLength: 2048,
    touchCount: 0,
    pixels: screen.width * 4,
    contents: [
        currentTime,
        new Container(null, {left: 0, right: 0, height: 110, contents: [status, timer],}),
        new Container(null, {
            left: screen.round ? 48 : 12,
            right: screen.round ? 48 : 12,
            bottom: screen.round ? 30 : 8,
            height: 50,
            contents: [
                new Content(null, {left: 0, right: 0, top: 0, height: 1, skin: divider,}),
                new Label(null, {left: 0, width: 78, top: 5, height: 14, style: captionStyle, string: "LAST END",}),
                new Label(null, {right: 0, width: 78, top: 5, height: 14, style: captionStyle, string: "LASTED",}),
                lastEndTime,
                lastDuration,
            ],
        }),
    ],
});

function update() {
    const now = Math.floor(Date.now() / 1000);
    currentTime.string = clock(now);
    lastEndTime.string = clock(history.lastEnd);
    lastDuration.string = history.durations.length ? duration(history.durations[history.durations.length - 1]) : "--:--";

    if (history.running) {
        status.string = "CONTRACTION";
        timer.string = duration(Math.max(0, now - history.starts[history.starts.length - 1]));
    } else {
        const estimate = history.nextEstimate;
        const timeLeft = estimate === null ? 0 : Math.max(0, Math.ceil(estimate - now))
        status.string = timeLeft === 0 ? "READY" : "NEXT IN";
        timer.string = timeLeft === 0 ? "--:--" : duration(timeLeft);
    }
}

const button = new Button({
    types: ["select"],
    onPush(down) {
        if (!down) return;
        history.toggle(Math.floor(Date.now() / 1000));
        update();
    },
});

function pad(value) {
    return value < 10 ? "0" + value : String(value);
}

function clock(timestamp) {
    if (timestamp === null) return "--:--";
    const date = new Date(timestamp * 1000);
    return pad(date.getHours()) + ":" + pad(date.getMinutes());
}

function duration(seconds) {
    return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
}

update();
watch.addEventListener("secondchange", update);

export default application;
