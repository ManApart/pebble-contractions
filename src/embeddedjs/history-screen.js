import {} from "piu/MC";

export default function createHistoryScreen(history, clock, duration) {
    const inset = screen.round ? 48 : 12;
    const rowCount = screen.round ? 3 : 4;
    const rowHeight = screen.round ? 42 : 36;
    const top = screen.round ? 68 : 60;
    const rows = [];
    let offset = 0;
    const captionStyle = new Style({font: "bold 14px Gothic", color: "silver", horizontal: "center"});
    const valueStyle = new Style({font: "18px Gothic", color: "white", horizontal: "center"});
    const titleStyle = new Style({font: "bold 18px Gothic", color: "white", horizontal: "center"});
    const divider = new Skin({fill: "gray"});

    const contents = [
        new Label(null, {
            left: 0, right: 0, top: screen.round ? 24 : 12, height: 26,
            style: titleStyle, string: "HISTORY",
        }),
        new Container(null, {
            left: inset, right: inset, top: top - 20, height: 18,
            contents: columns(captionStyle, ["START", "LASTED", "APART"], 18),
        }),
    ];

    for (let index = 0; index < rowCount; index++) {
        const labels = columns(valueStyle, ["", "", ""], 28);
        rows.push(labels);
        contents.push(new Container(null, {
            left: inset, right: inset, top: top + index * rowHeight, height: rowHeight,
            contents: [
                ...labels,
                new Content(null, {left: 0, right: 0, bottom: 0, height: 1, skin: divider}),
            ],
        }));
    }

    const position = new Label(null, {
        left: 0, right: 0, bottom: screen.round ? 24 : 4, height: 18, style: captionStyle,
    });
    const empty = new Label(null, {
        left: 0, right: 0, height: 26, style: valueStyle, string: "NO HISTORY",
    });
    contents.push(position, empty);

    const screenContent = new Container(null, {
        left: 0, right: 0, top: 0, bottom: 0, contents,
    });

    function update() {
        const count = history.durations.length;
        offset = Math.min(offset, Math.max(0, count - rowCount));
        empty.visible = count === 0;
        for (let row = 0; row < rowCount; row++) {
            const index = count - 1 - offset - row;
            const labels = rows[row];
            labels[0].string = index >= 0 ? clock(history.starts[index]) : "";
            labels[1].string = index >= 0 ? duration(history.durations[index]) : "";
            labels[2].string = index >= 0
                ? (index > 0 ? duration(history.starts[index] - history.starts[index - 1]) : "--:--")
                : "";
        }
        position.string = count ? `${offset + 1}-${Math.min(offset + rowCount, count)} / ${count}` : "";
    }

    return {
        content: screenContent,
        update,
        scroll(direction) {
            offset = Math.max(0, Math.min(offset + direction, history.durations.length - rowCount));
            update();
        },
    };
}

function columns(style, strings, height) {
    return [
        new Label(null, {left: 0, width: 54, top: 0, height, style, string: strings[0]}),
        new Label(null, {width: 54, top: 0, height, style, string: strings[1]}),
        new Label(null, {right: 0, width: 54, top: 0, height, style, string: strings[2]}),
    ];
}
