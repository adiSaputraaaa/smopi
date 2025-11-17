import * as XLSX from "xlsx"

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "START_SCRAPER") {
    runAutoScraper()
  }
})

async function runAutoScraper() {
  // === Buat floating popup di halaman ===
  const logOverlay = document.createElement("div")
  logOverlay.id = "smopi-log-overlay"
  Object.assign(logOverlay.style, {
    position: "fixed",
    top: "10px",
    right: "10px",
    width: "320px",
    maxHeight: "400px",
    overflowY: "auto",
    background: "rgba(0,0,0,0.85)",
    color: "white",
    padding: "10px",
    borderRadius: "8px",
    fontSize: "12px",
    zIndex: "99999",
    fontFamily: "monospace",
    boxShadow: "0 0 8px rgba(0,0,0,0.5)"
  })
  document.body.appendChild(logOverlay)

  log("🚀 Auto-scraper dimulai. Pastikan sudah login!")

  const wb = XLSX.utils.book_new()
  let sheetCount = 1
  function ensureOverlay() {
    let logOverlay = document.getElementById("smopi-log-overlay")
    if (!logOverlay) {
      logOverlay = document.createElement("div")
      logOverlay.id = "smopi-log-overlay"
      // ...style sama seperti sebelumnya...
      document.body.appendChild(logOverlay)
    }
    return logOverlay
  }

  function log(msg: string) {
    const logOverlay = ensureOverlay()
    const p = document.createElement("div")
    p.textContent = `• ${msg}`
    logOverlay.appendChild(p)
    logOverlay.scrollTop = logOverlay.scrollHeight
  }

  // ==============================
  async function waitForTable(
    selector: string,
    timeout = 5000
  ): Promise<HTMLTableElement | null> {
    return new Promise((resolve) => {
      const el = document.querySelector(selector) as HTMLTableElement
      if (el) return resolve(el)

      const observer = new MutationObserver(() => {
        const el = document.querySelector(selector) as HTMLTableElement
        if (el) {
          observer.disconnect()
          resolve(el)
        }
      })
      observer.observe(document.body, { childList: true, subtree: true })

      setTimeout(() => {
        observer.disconnect()
        resolve(null)
      }, timeout)
    })
  }

  async function scrapeCurrentPage(table: HTMLTableElement) {
    log("✔ Tabel ditemukan, mulai scraping...")

    const htmlRows = Array.from(table.querySelectorAll("tr"))
    const output: any[][] = []
    const occupied: Record<string, boolean> = {}
    let excelRow = 0

    for (const htmlRow of htmlRows) {
      excelRow++
      let excelCol = 0
      const cells = Array.from(htmlRow.querySelectorAll("th, td"))

      output[excelRow] = output[excelRow] || []

      for (const cell of cells) {
        while (occupied[`${excelRow}-${excelCol + 1}`]) excelCol++
        excelCol++

        const rowspan = parseInt(cell.getAttribute("rowspan") ?? "1")
        const colspan = parseInt(cell.getAttribute("colspan") ?? "1")

        let value = ""
        const input = cell.querySelector("input")
        if (input) value = input.value || ""
        else value = cell.textContent?.trim() || ""

        output[excelRow][excelCol] = value

        for (let r = excelRow; r < excelRow + rowspan; r++) {
          for (let c = excelCol; c < excelCol + colspan; c++) {
            occupied[`${r}-${c}`] = true
          }
        }
      }
    }

    const ws = XLSX.utils.aoa_to_sheet(output)
    ws["!merges"] = []
    XLSX.utils.book_append_sheet(wb, ws, "Sheet" + sheetCount)
    log(`✅ Sheet ${sheetCount} ditambahkan`)
    sheetCount++
    return true
  }

  async function processFilesOnPage() {
    let fileIcons = Array.from(
      document.querySelectorAll("span.glyphicon.glyphicon-file")
    )

    while (fileIcons.length) {
      const icon = fileIcons[0] as HTMLElement
      icon.click()
      log("✏ Klik ikon file... tunggu tabel muncul")

      const table = await waitForTable("table.table-form", 5000)
      if (!table) {
        log("❌ Tabel tidak muncul! Skip file ini")
      } else {
        await scrapeCurrentPage(table)
      }

      const backBtn = document.querySelector(
        "a.btn.btn-success.btn-small.pull-right"
      ) as HTMLElement
      if (backBtn) {
        backBtn.click()
        log("🔙 Klik tombol Kembali")
        await new Promise((r) => setTimeout(r, 800))
      }

      fileIcons = Array.from(
        document.querySelectorAll("span.glyphicon.glyphicon-file")
      )
    }
  }

  while (true) {
    await processFilesOnPage()

    const nextBtn = document.querySelector(
      "ul.pagination li.active + li a"
    ) as HTMLElement
    if (nextBtn && !nextBtn.classList.contains("disabled")) {
      nextBtn.click()
      log("➡ Klik Next page")
      await new Promise((r) => setTimeout(r, 1200))
    } else {
      break
    }
  }

  XLSX.writeFile(wb, "smopi_all_sheets.xlsx")
  log("🎉 Selesai! Semua sheet sudah dibuat")
  alert("✅ Semua sheet sudah dibuat! Cek file smopi_all_sheets.xlsx")
}
