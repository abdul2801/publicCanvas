class Board < ApplicationRecord
  has_many :strokes, dependent: :destroy
  
  validates :name, presence: true
  validates :slug, presence: true, uniqueness: true
  
  before_validation :generate_slug, on: :create
  
  def to_param
    slug
  end
  
  private
  
  def generate_slug
    self.slug ||= SecureRandom.hex(4)
  end
end
