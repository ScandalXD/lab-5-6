const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const hostname = "0.0.0.0";
const port = 4000;

const races = ["goblin", "orc", "troll"];
let monster = {
  race: "goblin",
  strength: 1,
  stamina: 1,
};

app.get("/return-monster", (req, res) => {
  monster = {
    race: races[Math.floor(Math.random() * races.length)],
    strength: Math.floor(Math.random() * 5) + 1,
    stamina: Math.floor(Math.random() * 10) + 1,
  };

  res.json(monster);
});

wss.on("connection", (ws) => {
  ws.on("message", () => {
    const chance = Math.random();

    if (chance < 0.25) {
      monster.strength += 1;
      monster.stamina += 2;

      ws.send(
        JSON.stringify({
          event: "buff",
          strengthDelta: 1,
          staminaDelta: 2,
        })
      );
    } else {
      ws.send(JSON.stringify({ event: "none" }));
    }
  });
});

server.listen(port, hostname, () => {
  console.log(`Server started on http://0.0.0.0:${port}`);
});
