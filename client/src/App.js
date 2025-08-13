import React, { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [clientId, setClientId] = useState(null);

  const eventSourceRef = useRef(null);

  // SSE 연결
  const connectSSE = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const eventSource = new EventSource("http://localhost:4000/events");
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setIsConnected(true);
      console.log("SSE 연결됨");
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "connection") {
          setClientId(data.clientId);
        }

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + Math.random(),
            ...data,
          },
        ]);
      } catch (error) {
        console.error("메시지 파싱 오류:", error);
      }
    };

    eventSource.onerror = (error) => {
      console.error("SSE 오류:", error);
      setIsConnected(false);

      // 3초 후 자동 재연결 시도
      setTimeout(() => {
        if (eventSource.readyState === EventSource.CLOSED) {
          console.log("재연결 시도...");
          connectSSE();
        }
      }, 3000);
    };
  };

  // SSE 연결 해제
  const disconnectSSE = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      setIsConnected(false);
      setMessages([]);
      setClientId(null);
    }
  };

  useEffect(() => {
    connectSSE();

    return () => {
      disconnectSSE();
    };
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <h1>SSE 테스트</h1>

        <div className="connection-status">
          <p>연결 상태: {isConnected ? "🟢 연결됨" : "🔴 연결 해제됨"}</p>
          {clientId && <p>클라이언트 ID: {clientId}</p>}
        </div>

        <div className="controls">
          <button onClick={connectSSE} disabled={isConnected}>
            연결
          </button>
          <button onClick={disconnectSSE} disabled={!isConnected}>
            연결 해제
          </button>
        </div>

        <div className="messages">
          <h3>수신된 메시지 ({messages.length}개)</h3>
          <div className="messages-container">
            {messages.map((msg) => (
              <div key={msg.id} className={`message ${msg.type}`}>
                <strong>[{msg.type.toUpperCase()}]</strong> {msg.message}
                <small>
                  {" "}
                  - {new Date(msg.timestamp).toLocaleString("ko-KR")}
                </small>
              </div>
            ))}
          </div>
        </div>
      </header>
    </div>
  );
}

export default App;
