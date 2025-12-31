# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2025_12_31_220112) do
  create_table "boards", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.string "name"
    t.string "slug"
    t.datetime "updated_at", null: false
  end

  create_table "strokes", force: :cascade do |t|
    t.integer "board_id"
    t.string "color"
    t.text "content"
    t.datetime "created_at", null: false
    t.integer "size"
    t.string "tool"
    t.datetime "updated_at", null: false
    t.float "x0"
    t.float "x1"
    t.float "y0"
    t.float "y1"
    t.index ["board_id"], name: "index_strokes_on_board_id"
  end
end
