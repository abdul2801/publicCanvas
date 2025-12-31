class AddBoardIdToStrokes < ActiveRecord::Migration[8.1]
  def change
    add_column :strokes, :board_id, :integer
    add_index :strokes, :board_id
  end
end
