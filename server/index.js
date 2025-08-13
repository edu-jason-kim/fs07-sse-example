const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

// 연결된 클라이언트들을 저장할 배열
let clients = [];

// SSE 엔드포인트 (클라이언트 연결)
app.get("/events", (req, res) => {
  // SSE 헤더 설정
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive", // 연결 유지
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Cache-Control",
  });

  // 클라이언트 ID 생성
  const clientId = Date.now();
  const newClient = {
    id: clientId,
    response: res,
  };

  // 클라이언트를 배열에 추가
  clients.push(newClient);
  console.log(`클라이언트 연결됨: ${clientId}, 총 ${clients.length}명`);

  // 연결 확인 메시지
  res.write(
    `data: ${JSON.stringify({
      type: "connection",
      message: "연결되었습니다!",
      clientId: clientId,
      timestamp: new Date().toISOString(),
    })}\n\n`
  );

  // 클라이언트 연결 해제 시 처리
  req.on("close", () => {
    console.log(`클라이언트 연결 해제: ${clientId}`);
    clients = clients.filter((client) => client.id !== clientId);
    console.log(`남은 클라이언트: ${clients.length}명`);
  });
});

// 모든 클라이언트에게 메시지 브로드캐스트
function broadcastToAll(data) {
  clients.forEach((client) => {
    try {
      client.response.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch (error) {
      console.error("메시지 전송 실패:", error);
    }
  });
}

// 테스트용 API 엔드포인트들
app.post("/broadcast", (req, res) => {
  const { message } = req.body;
  broadcastToAll({
    type: "broadcast",
    message: message,
    timestamp: new Date().toISOString(),
  });
  res.json({ success: true, message: "브로드캐스트 완료" });
});

app.post("/send-to-client", (req, res) => {
  const { clientId, message } = req.body;

  // 연결된 클라이언트를 찾아서
  const client = clients.find((c) => c.id === parseInt(clientId));

  // 전송할 메시지를 만들고
  const data = {
    type: "private",
    message: message,
    timestamp: new Date().toISOString(),
  };

  // 전송한다.
  client.response.write(`data: ${JSON.stringify(data)}\n\n`);

  res.json({ success: true, message: "메시지 전송 완료" });
});

// 주기적으로 시간 브로드캐스트 (테스트용)
setInterval(() => {
  if (clients.length > 0) {
    broadcastToAll({
      type: "time",
      message: `현재 시간: ${new Date().toLocaleString("ko-KR", {
        timeZone: "Asia/Seoul",
      })}`,
      timestamp: new Date().toISOString(),
    });
  }
}, 10000); // 10초마다

app.listen(PORT, () => {
  console.log(`SSE 서버가 포트 ${PORT}에서 실행 중입니다.`);
});
