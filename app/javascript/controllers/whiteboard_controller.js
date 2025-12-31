import { Controller } from "@hotwired/stimulus"
import consumer from "channels/consumer"

export default class extends Controller {
  static targets = ["canvas", "status", "userCount", "loadingOverlay", "ui", "info"]
  static values = { slug: String }

  connect() {
    this.ctx = this.canvasTarget.getContext("2d")
    
    this.isDrawing = false
    this.isPanning = false
    this.color = "#000000"
    this.size = 5
    this.tool = "pencil"
    this.users = new Set()
    this.strokes = []
    
    this.scale = 1
    this.offsetX = 0
    this.offsetY = 0
    
    setTimeout(() => this.resize(), 10)
    window.addEventListener("resize", this.resize.bind(this))
    
    this.subscription = consumer.subscriptions.create({ channel: "WhiteboardChannel", slug: this.slugValue }, {
      connected: () => {
        if (this.hasStatusTarget) this.statusTarget.textContent = "Connected"
      },
      disconnected: () => {
        if (this.hasStatusTarget) this.statusTarget.textContent = "Disconnected"
      },
      received: (data) => this.handleReceivedData(data)
    })
  }

  disconnect() {
    if (this.subscription) this.subscription.unsubscribe()
    window.removeEventListener("resize", this.resize.bind(this))
  }

  resize() {
    const dpr = window.devicePixelRatio || 1
    const rect = this.canvasTarget.getBoundingClientRect()
    this.canvasTarget.width = rect.width * dpr
    this.canvasTarget.height = rect.height * dpr
    this.ctx.scale(dpr, dpr)
    this.redraw()
  }

  startDrawing(event) {
    if (this.tool === "hand" || event.button === 1 || (event.button === 0 && event.shiftKey)) {
      this.isPanning = true
      this.lastMouseX = event.clientX
      this.lastMouseY = event.clientY
      this.canvasTarget.style.cursor = "grabbing"
      return
    }

    if (this.tool === "text") {
      this.createTextbox(event)
      return
    }

    this.isDrawing = true
    const { x, y } = this.getCoordinates(event)
    this.lastX = x
    this.lastY = y
    event.preventDefault()
  }

  createTextbox(event) {
    event.preventDefault()
    const { x, y } = this.getCoordinates(event)
    
    let clientX, clientY
    if (event.touches && event.touches.length > 0) {
      clientX = event.touches[0].clientX
      clientY = event.touches[0].clientY
    } else {
      clientX = event.clientX
      clientY = event.clientY
    }

    const input = document.createElement("input")
    input.type = "text"
    input.placeholder = "Type something..."
    input.style.position = "fixed"
    input.style.left = `${clientX}px`
    input.style.top = `${clientY}px`
    input.style.background = "rgba(255, 255, 255, 0.9)"
    input.style.border = "1px solid #eee"
    input.style.borderRadius = "4px"
    input.style.padding = "4px 8px"
    input.style.outline = "none"
    input.style.color = this.color
    input.style.font = `${Math.max(14, this.size * 3 * this.scale)}px Roboto, sans-serif`
    input.style.zIndex = "1000"
    input.style.transform = "translateY(-50%)"
    input.style.boxShadow = "0 2px 10px rgba(0,0,0,0.05)"
    
    document.body.appendChild(input)
    
    setTimeout(() => {
      input.focus()
      input.select()
    }, 10)

    const finishText = () => {
      const content = input.value.trim()
      if (content) {
        const stroke = { x0: x, y0: y, x1: x, y1: y, color: this.color, size: this.size, tool: "text", content: content }
        this.drawStroke(stroke)
        this.broadcastStroke(stroke)
        this.strokes.push(stroke)
      }
      input.remove()
    }

    input.addEventListener("blur", finishText)
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        input.blur()
      } else if (e.key === "Escape") {
        input.value = ""
        input.blur()
      }
    })
  }

  stopDrawing(event) {
    this.isDrawing = false
    this.isPanning = false
    this.updateCursor()
    event.preventDefault()
  }

  draw(event) {
    if (this.isPanning) {
      const dx = event.clientX - this.lastMouseX
      const dy = event.clientY - this.lastMouseY
      this.offsetX += dx / this.scale
      this.offsetY += dy / this.scale
      this.lastMouseX = event.clientX
      this.lastMouseY = event.clientY
      this.redraw()
      return
    }

    if (!this.isDrawing) return
    
    const { x, y } = this.getCoordinates(event)
    const drawColor = this.tool === "eraser" ? "#fcfcfc" : this.color
    const drawSize = this.tool === "eraser" ? this.size * 2 : this.size

    const stroke = { x0: this.lastX, y0: this.lastY, x1: x, y1: y, color: drawColor, size: drawSize, tool: this.tool }
    this.drawStroke(stroke)
    this.broadcastStroke(stroke)
    this.strokes.push(stroke)
    
    this.lastX = x
    this.lastY = y
    event.preventDefault()
  }

  zoom(event) {
    event.preventDefault()
    const delta = -event.deltaY
    const factor = Math.pow(1.1, delta / 100)
    const mouseX = event.clientX
    const mouseY = event.clientY
    
    const worldX = (mouseX / this.scale) - this.offsetX
    const worldY = (mouseY / this.scale) - this.offsetY
    
    this.scale *= factor
    this.scale = Math.max(0.1, Math.min(10, this.scale))
    
    this.offsetX = (mouseX / this.scale) - worldX
    this.offsetY = (mouseY / this.scale) - worldY
    
    this.redraw()
  }

  getCoordinates(event) {
    const rect = this.canvasTarget.getBoundingClientRect()
    let clientX, clientY
    if (event.touches && event.touches.length > 0) {
      clientX = event.touches[0].clientX
      clientY = event.touches[0].clientY
    } else {
      clientX = event.clientX
      clientY = event.clientY
    }
    return {
      x: (clientX - rect.left) / this.scale - this.offsetX,
      y: (clientY - rect.top) / this.scale - this.offsetY
    }
  }

  drawStroke(stroke) {
    this.ctx.save()
    this.ctx.scale(this.scale, this.scale)
    this.ctx.translate(this.offsetX, this.offsetY)
    
    if (stroke.tool === "text") {
      const fontSize = Math.max(14 / this.scale, stroke.size * 3)
      this.ctx.font = `${fontSize}px Roboto, sans-serif`
      this.ctx.fillStyle = stroke.color
      this.ctx.textBaseline = "middle"
      this.ctx.fillText(stroke.content, stroke.x0, stroke.y0)
    } else {
      this.ctx.beginPath()
      this.ctx.moveTo(stroke.x0, stroke.y0)
      this.ctx.lineTo(stroke.x1, stroke.y1)
      this.ctx.strokeStyle = stroke.color
      this.ctx.lineWidth = stroke.size
      this.ctx.lineCap = "round"
      this.ctx.stroke()
      this.ctx.closePath()
    }
    
    this.ctx.restore()
  }

  redraw() {
    this.clearCanvas()
    this.strokes.forEach(stroke => this.drawStroke(stroke))
  }

  broadcastStroke(stroke) {
    this.subscription.perform("draw", stroke)
  }
  
  handleReceivedData(data) {
    if (data.action === "snapshot") {
      this.uuid = data.uuid
      this.users.add(data.uuid)
      this.updateUserCount()
      this.strokes = data.strokes || []
      this.redraw()
      
      // Hide loading overlay and show UI
      if (this.hasLoadingOverlayTarget) {
        this.loadingOverlayTarget.classList.add("opacity-0")
        setTimeout(() => this.loadingOverlayTarget.remove(), 500)
      }
      if (this.hasCanvasTarget) this.canvasTarget.classList.remove("opacity-0")
      if (this.hasUiTarget) this.uiTarget.classList.remove("opacity-0")
      if (this.hasInfoTarget) this.infoTarget.classList.remove("opacity-0")
    } else if (data.action === "draw") {
      const stroke = { x0: data.x0, y0: data.y0, x1: data.x1, y1: data.y1, color: data.color, size: data.size, tool: data.tool, content: data.content }
      this.strokes.push(stroke)
      if (this.uuid && data.uuid === this.uuid) return
      this.drawStroke(stroke)
    } else if (data.action === "clear") {
      this.strokes = []
      this.redraw()
    } else if (data.action === "join") {
      if (this.uuid && data.uuid === this.uuid) return
      this.users.add(data.uuid)
      this.updateUserCount()
      this.showToast("Someone joined")
      this.subscription.perform("announce_presence")
    } else if (data.action === "presence") {
      if (this.uuid && data.uuid === this.uuid) return
      this.users.add(data.uuid)
      this.updateUserCount()
    } else if (data.action === "leave") {
      this.users.delete(data.uuid)
      this.updateUserCount()
      this.showToast("Someone left")
    }
  }

  updateUserCount() {
    if (this.hasUserCountTarget) {
      const count = this.users.size
      this.userCountTarget.textContent = `${count} ${count === 1 ? 'user' : 'users'} online`
    }
  }

  showToast(message) {
    const toast = document.createElement("div")
    toast.className = "fixed bottom-24 left-6 bg-gray-800/80 backdrop-blur-md text-white px-4 py-2 rounded-xl border border-white/10 shadow-2xl transition duration-300 opacity-0 transform translate-y-2 z-50"
    toast.textContent = message
    document.body.appendChild(toast)
    requestAnimationFrame(() => toast.classList.remove("opacity-0", "translate-y-2"))
    setTimeout(() => {
      toast.classList.add("opacity-0", "translate-y-2")
      setTimeout(() => toast.remove(), 300)
    }, 3000)
  }

  setTool(event) {
    this.tool = event.currentTarget.dataset.tool
    this.element.querySelectorAll("[data-tool]").forEach(btn => {
      btn.classList.remove("bg-[#111]", "text-white", "hover:bg-[#333]")
      btn.classList.add("text-[#777]", "hover:bg-[#f0f0f0]", "hover:text-[#000]")
    })
    event.currentTarget.classList.add("bg-[#111]", "text-white", "hover:bg-[#333]")
    event.currentTarget.classList.remove("text-[#777]", "hover:bg-[#f0f0f0]", "hover:text-[#000]")
    this.updateCursor()
  }

  updateCursor() {
    if (this.tool === "hand") {
      this.canvasTarget.style.cursor = "grab"
    } else if (this.tool === "text") {
      this.canvasTarget.style.cursor = "text"
    } else if (this.tool === "eraser") {
      this.canvasTarget.style.cursor = "crosshair"
    } else {
      this.canvasTarget.style.cursor = "crosshair"
    }
  }

  setColor(event) {
    this.color = event.currentTarget.dataset.color
    this.tool = "pencil"
    const pencilBtn = this.element.querySelector('[data-tool="pencil"]')
    if (pencilBtn) this.setTool({ currentTarget: pencilBtn })
  }

  setSize(event) {
    this.size = event.target.value
  }

  resetView() {
    this.scale = 1
    this.offsetX = 0
    this.offsetY = 0
    this.redraw()
  }
  
  save() {
    const link = document.createElement('a')
    link.download = `whiteboard-${this.slugValue}-${new Date().toISOString()}.png`
    link.href = this.canvasTarget.toDataURL()
    link.click()
  }
  
  clearCanvas() {
    const dpr = window.devicePixelRatio || 1
    this.ctx.clearRect(0, 0, this.canvasTarget.width / dpr, this.canvasTarget.height / dpr)
  }
}
