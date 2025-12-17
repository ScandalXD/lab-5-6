import React, { useEffect, useRef, useState } from "react";
import { View, Text, Button, ScrollView, ActivityIndicator } from "react-native";
import { styles } from "./styles";

function hit_points(strength: number): number {
  return Math.floor((Math.floor(Math.random() * 6 + 1) - 0.5) * strength);
}

type EnemyRace = "orc" | "goblin" | "troll";
type Result = "playing" | "win" | "lose";

const SERVER_IP = "192.168.1.102";
const HTTP_BASE = `http://${SERVER_IP}:4000`;
const WS_URL = `ws://${SERVER_IP}:4000`;

function Enemy(props: {
  race: EnemyRace;
  strength: number;
  startStamina: number;
  damage: number;
  round: number;
  battleEnded: boolean;
  staminaBoost: number;
  staminaBoostId: number;
  onDead: () => void;
  onStaminaChange: (v: number) => void;
}) {
  const [stamina, setStamina] = useState(props.startStamina);
  const prevRoundRef = useRef(0);
  const prevBoostIdRef = useRef(0);

  useEffect(() => {
    setStamina(props.startStamina);
  }, [props.startStamina, props.race]);

  useEffect(() => {
    if (props.battleEnded) return;
    if (props.round === prevRoundRef.current) return;
    prevRoundRef.current = props.round;
    if (props.damage <= 0) return;
    setStamina((prev) => Math.max(0, prev - props.damage));
  }, [props.round, props.damage, props.battleEnded]);

  useEffect(() => {
    if (props.battleEnded) return;
    if (props.staminaBoostId === 0) return;
    if (props.staminaBoostId === prevBoostIdRef.current) return;
    prevBoostIdRef.current = props.staminaBoostId;
    if (props.staminaBoost === 0) return;
    setStamina((prev) => Math.max(0, prev + props.staminaBoost));
  }, [props.staminaBoostId, props.staminaBoost, props.battleEnded]);

  useEffect(() => {
    props.onStaminaChange(stamina);
    if (!props.battleEnded && stamina <= 0) props.onDead();
  }, [stamina]);

  return (
    <View style={styles.card}>
      <Text style={styles.name}>Wróg: {props.race}</Text>
      <Text>Siła: {props.strength}</Text>
      <Text style={styles.hp}>Wytrzymałość: {stamina}</Text>
    </View>
  );
}

export default function Index() {
  const playerStrength = 3;
  const [playerStamina, setPlayerStamina] = useState(70);

  const [enemyRace, setEnemyRace] = useState<EnemyRace>("goblin");
  const [enemyStrength, setEnemyStrength] = useState(2);
  const [enemyStartStamina, setEnemyStartStamina] = useState(5);
  const [enemyStaminaMirror, setEnemyStaminaMirror] = useState(5);

  const [enemyDamage, setEnemyDamage] = useState(0);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<Result>("playing");
  const [log, setLog] = useState<string[]>([]);
  const [loadingEnemy, setLoadingEnemy] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const wsReadyRef = useRef(false);

  const [staminaBoost, setStaminaBoost] = useState(0);
  const [staminaBoostId, setStaminaBoostId] = useState(0);

  const battleEnded = result !== "playing";

  function pushLog(line: string) {
    setLog((l) => [line, ...l].slice(0, 40));
  }

  async function fetchEnemyFromHttp() {
    setLoadingEnemy(true);
    try {
      const res = await fetch(`${HTTP_BASE}/return-monster`);
      const data = await res.json();

      setEnemyRace(data.race);
      setEnemyStrength(data.strength);
      setEnemyStartStamina(data.stamina);
      setEnemyStaminaMirror(data.stamina);

      pushLog(`HTTP: wróg ${data.race}, siła ${data.strength}, wytrz ${data.stamina}`);
    } catch {
      pushLog("HTTP: błąd (sprawdź IP/serwer)");
    } finally {
      setLoadingEnemy(false);
    }
  }

  function openWsIfNeeded() {
    if (wsRef.current) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      wsReadyRef.current = true;
      pushLog("WS: połączono");
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.event === "buff") {
          if (typeof msg.strengthDelta === "number") {
            setEnemyStrength((s) => Math.max(1, s + msg.strengthDelta));
            pushLog(`WS: buff siły +${msg.strengthDelta}`);
          }
          if (typeof msg.staminaDelta === "number") {
            setStaminaBoost(msg.staminaDelta);
            setStaminaBoostId((x) => x + 1);
            pushLog(`WS: buff wytrz +${msg.staminaDelta}`);
          }
        } else if (msg.event === "debuff") {
          if (typeof msg.strengthDelta === "number") {
            setEnemyStrength((s) => Math.max(1, s + msg.strengthDelta));
            pushLog(`WS: debuff siły ${msg.strengthDelta}`);
          }
        }
      } catch {}
    };

    ws.onclose = () => {
      wsReadyRef.current = false;
      wsRef.current = null;
      pushLog("WS: rozłączono");
    };

    ws.onerror = () => {
      pushLog("WS: błąd");
    };
  }

  function closeWs() {
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {}
      wsRef.current = null;
      wsReadyRef.current = false;
    }
  }

  function wsCheckRandomEvent() {
    const ws = wsRef.current;
    if (!ws || !wsReadyRef.current) return;
    try {
      ws.send("check");
    } catch {}
  }

  function newFight() {
    closeWs();
    setPlayerStamina(70);
    setEnemyDamage(0);
    setRound(0);
    setResult("playing");
    setLog([]);
    setStaminaBoost(0);
    setStaminaBoostId(0);
    fetchEnemyFromHttp();
  }

  useEffect(() => {
    newFight();
    return () => closeWs();
  }, []);

  useEffect(() => {
    if (battleEnded) closeWs();
    if (!battleEnded) openWsIfNeeded();
  }, [battleEnded]);

  useEffect(() => {
    if (battleEnded) return;
    if (playerStamina <= 0) return;
    if (enemyStaminaMirror <= 0) return;

    const t = setInterval(() => wsCheckRandomEvent(), 2500);
    return () => clearInterval(t);
  }, [battleEnded, playerStamina, enemyStaminaMirror]);

  function enemyDead() {
    if (result === "playing") {
      setResult("win");
      pushLog("Zwycięstwo!");
    }
  }

  function nextRound() {
    if (battleEnded || loadingEnemy) return;

    wsCheckRandomEvent();

    const playerHit = hit_points(playerStrength);
    setEnemyDamage(playerHit);
    setRound((r) => r + 1);
    pushLog(`Runda: gracz zadaje ${playerHit}`);

    const enemyWouldSurvive = enemyStaminaMirror - playerHit > 0;

    if (enemyWouldSurvive) {
      const enemyHit = hit_points(enemyStrength);
      pushLog(`Runda: wróg zadaje ${enemyHit}`);

      const willLose = enemyHit > playerStamina || playerStamina - enemyHit <= 0;
      setPlayerStamina(Math.max(0, playerStamina - enemyHit));

      if (willLose) {
        setResult("lose");
        pushLog("Porażka...");
      }
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Laboratorium 5 i 6</Text>

      <View style={styles.card}>
        <Text style={styles.name}>Gracz</Text>
        <Text>Siła: {playerStrength}</Text>
        <Text style={styles.hp}>Wytrzymałość: {playerStamina}</Text>
      </View>

      {loadingEnemy ? (
        <View style={styles.card}>
          <ActivityIndicator />
          <Text>Ładowanie (HTTP)...</Text>
        </View>
      ) : (
        <Enemy
          race={enemyRace}
          strength={enemyStrength}
          startStamina={enemyStartStamina}
          damage={enemyDamage}
          round={round}
          battleEnded={battleEnded}
          staminaBoost={staminaBoost}
          staminaBoostId={staminaBoostId}
          onDead={enemyDead}
          onStaminaChange={setEnemyStaminaMirror}
        />
      )}

      <View style={styles.buttonsRow}>
        <Button title="Następna runda" onPress={nextRound} disabled={battleEnded || loadingEnemy} />
        <Button title="Nowa walka" onPress={newFight} />
      </View>

      {result === "win" && <Text style={styles.resultWin}>Zwycięstwo!</Text>}
      {result === "lose" && <Text style={styles.resultLose}>Porażka...</Text>}

      <View style={styles.logBox}>
        <ScrollView keyboardShouldPersistTaps="always">
          {log.map((l, i) => (
            <Text key={`${i}-${l}`} style={styles.logLine}>
              • {l}
            </Text>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}
