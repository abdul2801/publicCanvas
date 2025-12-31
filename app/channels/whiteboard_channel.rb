class WhiteboardChannel < ApplicationCable::Channel
  def subscribed
    @board = Board.find_by!(slug: params[:slug])
    stream_from "whiteboard_channel_#{@board.slug}"
    
    # Send all existing strokes as a single snapshot to the new subscriber
    strokes = @board.strokes.map do |s|
      { x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, color: s.color, size: s.size, tool: s.tool, content: s.content }
    end
    
    transmit({ action: "snapshot", strokes: strokes, uuid: uuid })
    ActionCable.server.broadcast("whiteboard_channel_#{@board.slug}", { action: "join", uuid: uuid })
  end

  def announce_presence
    ActionCable.server.broadcast("whiteboard_channel_#{@board.slug}", { action: "presence", uuid: uuid })
  end

  def unsubscribed
    ActionCable.server.broadcast("whiteboard_channel_#{@board.slug}", { action: "leave", uuid: uuid })
  end

  def draw(data)
    # Save the stroke to the database
    @board.strokes.create!(
      x0: data["x0"],
      y0: data["y0"],
      x1: data["x1"],
      y1: data["y1"],
      color: data["color"],
      size: data["size"],
      tool: data["tool"],
      content: data["content"]
    )
    
    ActionCable.server.broadcast("whiteboard_channel_#{@board.slug}", data.merge(action: "draw", uuid: uuid))
  end

  def clear
    @board.strokes.delete_all
    ActionCable.server.broadcast("whiteboard_channel_#{@board.slug}", { action: "clear", uuid: uuid })
  end
end
