import {} from "piu/MC";
import Button from "pebble/button";
import Contractions from "./contractions";
import createHistoryScreen from "./history-screen";
import createAddScreen from "./add-screen";
import setupExport from "./export";

let historyScreen = null;
let addScreen = null;

class ApplicationBehavior extends Behavior {
    onPressBack(application) {
        if (addScreen) {
            if (!addScreen.back()) closeAddScreen();
            return true;
        }
        if (!historyScreen) return false;
        if (historyScreen.cancelDelete()) return true;
        application.replace(historyScreen.content, mainScreen);
        historyScreen = null;
        application.purge();
        update();
        return true;
    }
}

class PlayIconBehavior extends Behavior {
    onDraw(port) {
        for (let x = 0; x < 12; x++) {
            const inset = Math.floor(x * 8 / 12);
            port.fillColor("white", x, inset, 1, 16 - inset * 2);
        }
    }
}

const history = new Contractions();
setupExport(history);
const {mainScreen, status, timer, currentTime, lastEndTime, lastDuration} = createMainScreen();

function createMainScreen() {
    const divider = new Skin({fill: "gray"});
    const iconSkin = new Skin({fill: "white"});
    const footerBottom = screen.round ? 30 : 8;
    const footerHeight = 50;
    const iconAreaHeight = screen.height - footerBottom - footerHeight;
    const iconRight = screen.round ? 20 : 8;
    const captionStyle = new Style({font: "bold 14px Gothic", color: "silver", horizontal: "center"});
    const statusStyle = new Style({font: "bold 18px Gothic", color: "white", horizontal: "center"});
    const timerStyle = new Style({font: "42px Leco", color: "white", horizontal: "center"});
    const timeStyle = new Style({font: "bold 24px Gothic", color: "white", horizontal: "center"});
    const status = new Label(null, {left: 8, right: 8, top: 0, height: 26, style: statusStyle});
    const timer = new Label(null, {left: 0, right: 0, top: 30, height: 58, style: timerStyle});
    const currentTime = new Label(null, {left: 0, right: 0, top: 12, height: 30, style: timeStyle});
    const lastEndTime = new Label(null, {left: 0, width: 78, bottom: 0, height: 30, style: statusStyle});
    const lastDuration = new Label(null, {right: 0, width: 78, bottom: 0, height: 30, style: timeStyle});

    function iconTop(index, height) {
        return Math.round(iconAreaHeight * (index + 0.5) / 3 - height / 2);
    }

    const mainScreen = new Container(null, {
    left: 0, right: 0, top: 0, bottom: 0,
    contents: [
        currentTime,
        new Container(null, {
            right: iconRight,
            top: iconTop(0, 12),
            width: 16, height: 12,
            contents: [
                new Content(null, {left: 0, right: 0, top: 0, height: 2, skin: iconSkin}),
                new Content(null, {left: 0, right: 0, top: 5, height: 2, skin: iconSkin}),
                new Content(null, {left: 0, right: 0, top: 10, height: 2, skin: iconSkin}),
            ],
        }),
        new Container(null, {left: 0, right: 0, height: 110, contents: [status, timer],}),
        new Port(null, {
            right: iconRight, top: iconTop(1, 16), width: 12, height: 16,
            Behavior: PlayIconBehavior,
        }),
        new Container(null, {
            right: iconRight, top: iconTop(2, 16), width: 16, height: 16,
            contents: [
                new Content(null, {left: 0, right: 0, top: 7, height: 2, skin: iconSkin}),
                new Content(null, {left: 7, width: 2, top: 0, bottom: 0, skin: iconSkin}),
            ],
        }),
        new Container(null, {
            left: screen.round ? 48 : 12,
            right: screen.round ? 48 : 12,
            bottom: footerBottom,
            height: footerHeight,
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
    return {mainScreen, status, timer, currentTime, lastEndTime, lastDuration};
}

function update() {
    if (historyScreen || addScreen) return;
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

function showHistory() {
    historyScreen = createHistoryScreen(history, clock, duration);
    application.replace(mainScreen, historyScreen.content);
    historyScreen.update();
}

function showAddScreen() {
    addScreen = createAddScreen(history, pad);
    application.replace(mainScreen, addScreen.content);
    addScreen.update();
}

function closeAddScreen() {
    application.replace(addScreen.content, mainScreen);
    addScreen = null;
    application.purge();
    update();
}

const application = new Application(null, {
    Behavior: ApplicationBehavior,
    skin: new Skin({fill: "black"}),
    displayListLength: 2048,
    touchCount: 0,
    pixels: screen.width * 4,
    contents: [mainScreen],
});

const button = new Button({
    types: ["select", "up", "down"],
    single: {repeat: 150},
    onPush(down, type, recognizer, count, repeat) {
        if (!down || recognizer !== "single") return;
        if (type === "select" && repeat) return;
        if (addScreen) {
            if (type === "up" || type === "down") {
                addScreen.adjust(type === "up" ? 1 : -1);
            } else if (type === "select" && addScreen.select()) {
                closeAddScreen();
            }
        } else if (historyScreen) {
            if (type === "up" || type === "down") {
                historyScreen.scroll(type === "down" ? 1 : -1);
            } else if (type === "select") {
                historyScreen.select();
            }
        } else if (type === "up" && !repeat) {
            showHistory();
        } else if (type === "down" && !repeat) {
            showAddScreen();
        } else if (type === "select") {
            history.toggle(Math.floor(Date.now() / 1000));
            update();
        }
    },
});

function pad(value) {
    return value < 10 ? "0" + value : String(value);
}

function clock(timestamp) {
    if (timestamp === null) return "--:--";
    const date = new Date(timestamp * 1000);
    return (date.getHours() % 12 || 12) + ":" + pad(date.getMinutes())
        + (date.getHours() < 12 ? " am" : " pm");
}

function duration(seconds) {
    return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
}

update();
watch.addEventListener("secondchange", update);

export default application;
