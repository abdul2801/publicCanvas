class WhiteboardsController < ApplicationController
  def index
    @boards = Board.all.order(created_at: :desc)
    if params[:query].present?
      @boards = @boards.where("name LIKE ?", "%#{params[:query]}%")
    end
  end

  def show
    @board = Board.find_by!(slug: params[:id])
  end

  def create
    @board = Board.new(board_params)
    if @board.save
      redirect_to whiteboard_path(@board)
    else
      redirect_to root_path, alert: "Could not create board"
    end
  end

  private

  def board_params
    params.require(:board).permit(:name)
  end
end
