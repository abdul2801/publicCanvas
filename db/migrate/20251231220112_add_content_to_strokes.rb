class AddContentToStrokes < ActiveRecord::Migration[8.1]
  def change
    add_column :strokes, :content, :text
  end
end
