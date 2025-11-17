import { useState } from "react"

function IndexPopup() {
  const [status, setStatus] = useState("")

  const startScraper = () => {
    setStatus("Menjalankan...")

    // Kirim pesan ke content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: "START_SCRAPER" })
        setStatus("Scraper dijalankan!")
      } else {
        setStatus("Gagal: Tab tidak ditemukan")
      }
    })
  }

  return (
    <div style={{ padding: 16 }}>
      <h2>🟩 SMOPI Scraper</h2>

      <button
        style={{
          padding: "8px 14px",
          background: "#2563eb",
          color: "white",
          borderRadius: 6,
          marginTop: 10,
          cursor: "pointer"
        }}
        onClick={startScraper}>
        Jalankan Scraper
      </button>

      <p style={{ marginTop: 10, fontSize: 14 }}>
        Status: <b>{status}</b>
      </p>
    </div>
  )
}

export default IndexPopup
