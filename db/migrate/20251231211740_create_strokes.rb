class CreateStrokes < ActiveRecord::Migration[8.1]
  def change
    create_table :strokes do |t|
      t.float :x0
      t.float :y0
      t.float :x1
      t.float :y1
      t.string :color
      t.integer :size

      t.timestamps
    end
  end
end
