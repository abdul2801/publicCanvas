class AddToolToStrokes < ActiveRecord::Migration[8.1]
  def change
    add_column :strokes, :tool, :string
  end
end
