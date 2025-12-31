import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["input", "board"]

  filter() {
    const query = this.inputTarget.value.toLowerCase()
    let hasResults = false
    
    this.boardTargets.forEach(board => {
      const name = board.dataset.boardName.toLowerCase()
      if (name.includes(query)) {
        board.classList.remove("hidden")
        hasResults = true
      } else {
        board.classList.add("hidden")
      }
    })

    this.updateNoResults(hasResults)
  }

  updateNoResults(hasResults) {
    let noResultsMsg = this.element.querySelector("#no-results-msg")
    
    if (!hasResults) {
      if (!noResultsMsg) {
        noResultsMsg = document.createElement("div")
        noResultsMsg.id = "no-results-msg"
        noResultsMsg.className = "py-16 text-center bg-[#fafafa] rounded-[2rem] border border-dashed border-[#eee] h-full flex items-center justify-center"
        noResultsMsg.innerHTML = '<p class="text-[#ccc] font-light italic">No matching canvases found.</p>'
        this.listTarget.appendChild(noResultsMsg)
      }
    } else if (noResultsMsg) {
      noResultsMsg.remove()
    }
  }
}
